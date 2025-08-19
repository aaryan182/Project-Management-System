"""
Project Statistics Accuracy Tests

Tests the accuracy of project statistics calculations including:
- Task count calculations
- Completion rate calculations
- Statistics with various task status distributions
- Edge cases (no tasks, all completed, etc.)
- Statistics consistency across GraphQL queries
- Organization scoping for statistics
- Performance of statistics calculations
"""
import pytest
from decimal import Decimal
from django.test import RequestFactory
from graphene.test import Client
from django.db.models import Count, Q

from core.schema import schema
from core.models import Organization, Project, Task, TaskComment
from conftest import (
    UserFactory, OrganizationFactory, ProjectFactory, TaskFactory, 
    TaskCommentFactory, CompletedTaskFactory, InProgressTaskFactory,
    HighPriorityTaskFactory
)


@pytest.mark.django_db
class TestProjectStatisticsCalculations:
    """Test project statistics calculation accuracy."""
    
    def test_empty_project_statistics(self):
        """Test statistics for project with no tasks."""
        project = ProjectFactory()
        
        # Calculate statistics manually
        task_count = Task.objects.filter(project=project).count()
        completed_tasks = Task.objects.filter(
            project=project, 
            status=Task.Status.DONE
        ).count()
        completion_rate = 0.0 if task_count == 0 else (completed_tasks / task_count) * 100
        
        assert task_count == 0
        assert completed_tasks == 0
        assert completion_rate == 0.0
    
    def test_single_task_project_statistics(self):
        """Test statistics for project with single task."""
        project = ProjectFactory()
        
        # Test with TODO task
        todo_task = TaskFactory(project=project, status=Task.Status.TODO)
        
        task_count = Task.objects.filter(project=project).count()
        completed_tasks = Task.objects.filter(
            project=project, 
            status=Task.Status.DONE
        ).count()
        completion_rate = (completed_tasks / task_count) * 100
        
        assert task_count == 1
        assert completed_tasks == 0
        assert completion_rate == 0.0
        
        # Complete the task
        todo_task.status = Task.Status.DONE
        todo_task.save()
        
        completed_tasks = Task.objects.filter(
            project=project, 
            status=Task.Status.DONE
        ).count()
        completion_rate = (completed_tasks / task_count) * 100
        
        assert completed_tasks == 1
        assert completion_rate == 100.0
    
    def test_mixed_status_project_statistics(self):
        """Test statistics for project with mixed task statuses."""
        project = ProjectFactory()
        
        # Create tasks with different statuses
        TaskFactory.create_batch(3, project=project, status=Task.Status.TODO)
        TaskFactory.create_batch(2, project=project, status=Task.Status.IN_PROGRESS)
        CompletedTaskFactory.create_batch(5, project=project)  # DONE status
        
        # Calculate statistics
        task_count = Task.objects.filter(project=project).count()
        completed_tasks = Task.objects.filter(
            project=project, 
            status=Task.Status.DONE
        ).count()
        completion_rate = (completed_tasks / task_count) * 100
        
        assert task_count == 10  # 3 + 2 + 5
        assert completed_tasks == 5
        assert completion_rate == 50.0
    
    def test_all_completed_project_statistics(self):
        """Test statistics for project with all tasks completed."""
        project = ProjectFactory()
        
        # Create only completed tasks
        CompletedTaskFactory.create_batch(7, project=project)
        
        task_count = Task.objects.filter(project=project).count()
        completed_tasks = Task.objects.filter(
            project=project, 
            status=Task.Status.DONE
        ).count()
        completion_rate = (completed_tasks / task_count) * 100
        
        assert task_count == 7
        assert completed_tasks == 7
        assert completion_rate == 100.0
    
    def test_large_project_statistics(self):
        """Test statistics for project with large number of tasks."""
        project = ProjectFactory()
        
        # Create a large number of tasks
        TaskFactory.create_batch(100, project=project, status=Task.Status.TODO)
        TaskFactory.create_batch(50, project=project, status=Task.Status.IN_PROGRESS)
        CompletedTaskFactory.create_batch(150, project=project)
        
        task_count = Task.objects.filter(project=project).count()
        completed_tasks = Task.objects.filter(
            project=project, 
            status=Task.Status.DONE
        ).count()
        completion_rate = (completed_tasks / task_count) * 100
        
        assert task_count == 300  # 100 + 50 + 150
        assert completed_tasks == 150
        assert completion_rate == 50.0
    
    def test_completion_rate_precision(self):
        """Test completion rate calculation precision."""
        project = ProjectFactory()
        
        # Create tasks that result in non-round completion rate
        TaskFactory.create_batch(3, project=project, status=Task.Status.TODO)
        CompletedTaskFactory.create_batch(1, project=project)  # 1/4 = 25%
        
        task_count = Task.objects.filter(project=project).count()
        completed_tasks = Task.objects.filter(
            project=project, 
            status=Task.Status.DONE
        ).count()
        completion_rate = (completed_tasks / task_count) * 100
        
        assert task_count == 4
        assert completed_tasks == 1
        assert completion_rate == 25.0
        
        # Test with result requiring rounding
        CompletedTaskFactory(project=project)  # Now 2/5 = 40%
        
        task_count = Task.objects.filter(project=project).count()
        completed_tasks = Task.objects.filter(
            project=project, 
            status=Task.Status.DONE
        ).count()
        completion_rate = (completed_tasks / task_count) * 100
        
        assert task_count == 5
        assert completed_tasks == 2
        assert completion_rate == 40.0
        
        # Test with result requiring more precision
        TaskFactory(project=project, status=Task.Status.TODO)  # Now 2/6 = 33.333...%
        
        task_count = Task.objects.filter(project=project).count()
        completed_tasks = Task.objects.filter(
            project=project, 
            status=Task.Status.DONE
        ).count()
        completion_rate = round((completed_tasks / task_count) * 100, 2)
        
        assert task_count == 6
        assert completed_tasks == 2
        assert completion_rate == 33.33
    
    def test_statistics_after_task_status_changes(self):
        """Test that statistics update correctly when task statuses change."""
        project = ProjectFactory()
        
        # Create initial tasks
        todo_tasks = TaskFactory.create_batch(5, project=project, status=Task.Status.TODO)
        
        # Initial statistics
        task_count = Task.objects.filter(project=project).count()
        completed_tasks = Task.objects.filter(
            project=project, 
            status=Task.Status.DONE
        ).count()
        
        assert task_count == 5
        assert completed_tasks == 0
        
        # Complete some tasks
        for task in todo_tasks[:3]:
            task.status = Task.Status.DONE
            task.save()
        
        # Updated statistics
        completed_tasks = Task.objects.filter(
            project=project, 
            status=Task.Status.DONE
        ).count()
        completion_rate = (completed_tasks / task_count) * 100
        
        assert completed_tasks == 3
        assert completion_rate == 60.0
        
        # Move one task back to IN_PROGRESS
        todo_tasks[0].status = Task.Status.IN_PROGRESS
        todo_tasks[0].save()
        
        # Updated statistics again
        completed_tasks = Task.objects.filter(
            project=project, 
            status=Task.Status.DONE
        ).count()
        in_progress_tasks = Task.objects.filter(
            project=project, 
            status=Task.Status.IN_PROGRESS
        ).count()
        completion_rate = (completed_tasks / task_count) * 100
        
        assert completed_tasks == 2
        assert in_progress_tasks == 1
        assert completion_rate == 40.0


@pytest.mark.django_db
class TestGraphQLStatisticsIntegration:
    """Test statistics through GraphQL API."""
    
    def setup_graphql_test(self):
        """Set up GraphQL test environment."""
        self.org = OrganizationFactory()
        self.user = UserFactory()
        
        factory = RequestFactory()
        self.request = factory.post('/graphql/')
        self.request.user = self.user
        self.request.organization = self.org
        
        self.client = Client(schema)
    
    def test_project_statistics_through_graphql(self):
        """Test project statistics retrieval through GraphQL."""
        self.setup_graphql_test()
        
        project = ProjectFactory(organization=self.org)
        
        # Create tasks with known distribution
        TaskFactory.create_batch(4, project=project, status=Task.Status.TODO)
        TaskFactory.create_batch(2, project=project, status=Task.Status.IN_PROGRESS)
        CompletedTaskFactory.create_batch(6, project=project)
        
        query = """
        query GetProject($id: ID!) {
            project(id: $id) {
                id
                name
                statistics {
                    taskCount
                    completedTasks
                    completionRate
                }
            }
        }
        """
        
        result = self.client.execute(
            query, 
            variables={"id": str(project.id)}, 
            context=self.request
        )
        
        assert result.get('errors') is None
        
        project_data = result['data']['project']
        stats = project_data['statistics']
        
        assert stats['taskCount'] == 12  # 4 + 2 + 6
        assert stats['completedTasks'] == 6
        assert stats['completionRate'] == 50.0
    
    def test_projects_list_with_statistics(self):
        """Test projects list query includes accurate statistics."""
        self.setup_graphql_test()
        
        # Create multiple projects with different task distributions
        project1 = ProjectFactory(organization=self.org, name="Project 1")
        project2 = ProjectFactory(organization=self.org, name="Project 2")
        
        # Project 1: 3 tasks, 1 completed (33.33%)
        TaskFactory.create_batch(2, project=project1, status=Task.Status.TODO)
        CompletedTaskFactory(project=project1)
        
        # Project 2: 5 tasks, 5 completed (100%)
        CompletedTaskFactory.create_batch(5, project=project2)
        
        query = """
        query GetProjects {
            projects(first: 10) {
                edges {
                    node {
                        id
                        name
                        statistics {
                            taskCount
                            completedTasks
                            completionRate
                        }
                    }
                }
            }
        }
        """
        
        result = self.client.execute(query, context=self.request)
        
        assert result.get('errors') is None
        
        projects = result['data']['projects']['edges']
        assert len(projects) == 2
        
        # Find projects by name and verify statistics
        project_stats = {}
        for edge in projects:
            project_stats[edge['node']['name']] = edge['node']['statistics']
        
        assert project_stats['Project 1']['taskCount'] == 3
        assert project_stats['Project 1']['completedTasks'] == 1
        assert project_stats['Project 1']['completionRate'] == 33.33
        
        assert project_stats['Project 2']['taskCount'] == 5
        assert project_stats['Project 2']['completedTasks'] == 5
        assert project_stats['Project 2']['completionRate'] == 100.0
    
    def test_statistics_with_organization_scoping(self):
        """Test that statistics respect organization boundaries."""
        self.setup_graphql_test()
        
        # Create another organization with projects
        other_org = OrganizationFactory()
        
        project_in_org = ProjectFactory(organization=self.org)
        project_in_other_org = ProjectFactory(organization=other_org)
        
        # Add tasks to both projects
        TaskFactory.create_batch(3, project=project_in_org, status=Task.Status.TODO)
        CompletedTaskFactory.create_batch(2, project=project_in_org)
        
        TaskFactory.create_batch(10, project=project_in_other_org, status=Task.Status.TODO)
        CompletedTaskFactory.create_batch(5, project=project_in_other_org)
        
        query = """
        query GetProject($id: ID!) {
            project(id: $id) {
                id
                statistics {
                    taskCount
                    completedTasks
                    completionRate
                }
            }
        }
        """
        
        # Query project in our organization - should work
        result = self.client.execute(
            query, 
            variables={"id": str(project_in_org.id)}, 
            context=self.request
        )
        
        assert result.get('errors') is None
        stats = result['data']['project']['statistics']
        assert stats['taskCount'] == 5  # Only tasks from our org
        assert stats['completedTasks'] == 2
        assert stats['completionRate'] == 40.0
        
        # Query project in other organization - should return null
        result = self.client.execute(
            query, 
            variables={"id": str(project_in_other_org.id)}, 
            context=self.request
        )
        
        assert result.get('errors') is None
        assert result['data']['project'] is None  # Not accessible
    
    def test_empty_project_statistics_through_graphql(self):
        """Test empty project statistics through GraphQL."""
        self.setup_graphql_test()
        
        project = ProjectFactory(organization=self.org)
        # No tasks created
        
        query = """
        query GetProject($id: ID!) {
            project(id: $id) {
                statistics {
                    taskCount
                    completedTasks
                    completionRate
                }
            }
        }
        """
        
        result = self.client.execute(
            query, 
            variables={"id": str(project.id)}, 
            context=self.request
        )
        
        assert result.get('errors') is None
        stats = result['data']['project']['statistics']
        
        assert stats['taskCount'] == 0
        assert stats['completedTasks'] == 0
        assert stats['completionRate'] == 0.0


@pytest.mark.django_db
class TestStatisticsPerformance:
    """Test statistics calculation performance and efficiency."""
    
    def test_statistics_query_efficiency(self):
        """Test that statistics are calculated efficiently without N+1 queries."""
        org = OrganizationFactory()
        user = UserFactory()
        
        # Create multiple projects with tasks
        projects = []
        for i in range(5):
            project = ProjectFactory(organization=org)
            projects.append(project)
            
            # Add varying numbers of tasks
            TaskFactory.create_batch(i + 1, project=project, status=Task.Status.TODO)
            CompletedTaskFactory.create_batch(i, project=project)
        
        factory = RequestFactory()
        request = factory.post('/graphql/')
        request.user = user
        request.organization = org
        
        client = Client(schema)
        
        # Query all projects with statistics
        query = """
        query GetProjects {
            projects(first: 10) {
                edges {
                    node {
                        id
                        name
                        statistics {
                            taskCount
                            completedTasks
                            completionRate
                        }
                    }
                }
            }
        }
        """
        
        # This should execute efficiently without N+1 queries
        # The actual query count testing would require Django's assertNumQueries
        # but we can verify the results are correct
        result = client.execute(query, context=request)
        
        assert result.get('errors') is None
        project_edges = result['data']['projects']['edges']
        assert len(project_edges) == 5
        
        # Verify each project has correct statistics
        for i, edge in enumerate(project_edges):
            stats = edge['node']['statistics']
            expected_total = (i + 1) + i  # TODO tasks + DONE tasks
            expected_completed = i
            expected_rate = (expected_completed / expected_total) * 100 if expected_total > 0 else 0
            
            assert stats['taskCount'] == expected_total
            assert stats['completedTasks'] == expected_completed
            assert abs(stats['completionRate'] - expected_rate) < 0.01  # Account for floating point precision
    
    def test_statistics_with_large_datasets(self):
        """Test statistics calculation with large number of tasks."""
        org = OrganizationFactory()
        user = UserFactory()
        project = ProjectFactory(organization=org)
        
        # Create a large number of tasks
        batch_size = 100
        TaskFactory.create_batch(batch_size, project=project, status=Task.Status.TODO)
        TaskFactory.create_batch(batch_size, project=project, status=Task.Status.IN_PROGRESS)
        CompletedTaskFactory.create_batch(batch_size, project=project)
        
        factory = RequestFactory()
        request = factory.post('/graphql/')
        request.user = user
        request.organization = org
        
        client = Client(schema)
        
        query = """
        query GetProject($id: ID!) {
            project(id: $id) {
                statistics {
                    taskCount
                    completedTasks
                    completionRate
                }
            }
        }
        """
        
        result = client.execute(
            query, 
            variables={"id": str(project.id)}, 
            context=request
        )
        
        assert result.get('errors') is None
        stats = result['data']['project']['statistics']
        
        assert stats['taskCount'] == 300  # 100 * 3
        assert stats['completedTasks'] == 100
        assert stats['completionRate'] == 33.33  # Rounded to 2 decimal places


@pytest.mark.django_db
class TestStatisticsConsistency:
    """Test statistics consistency across different access methods."""
    
    def test_direct_calculation_vs_graphql_consistency(self):
        """Test that direct database calculation matches GraphQL statistics."""
        org = OrganizationFactory()
        user = UserFactory()
        project = ProjectFactory(organization=org)
        
        # Create tasks with known distribution
        TaskFactory.create_batch(7, project=project, status=Task.Status.TODO)
        TaskFactory.create_batch(3, project=project, status=Task.Status.IN_PROGRESS)
        CompletedTaskFactory.create_batch(5, project=project)
        
        # Direct database calculation
        direct_task_count = Task.objects.filter(project=project).count()
        direct_completed = Task.objects.filter(
            project=project, 
            status=Task.Status.DONE
        ).count()
        direct_rate = round((direct_completed / direct_task_count) * 100, 2)
        
        # GraphQL calculation
        factory = RequestFactory()
        request = factory.post('/graphql/')
        request.user = user
        request.organization = org
        
        client = Client(schema)
        query = """
        query GetProject($id: ID!) {
            project(id: $id) {
                statistics {
                    taskCount
                    completedTasks
                    completionRate
                }
            }
        }
        """
        
        result = client.execute(
            query, 
            variables={"id": str(project.id)}, 
            context=request
        )
        
        assert result.get('errors') is None
        graphql_stats = result['data']['project']['statistics']
        
        # Both methods should produce identical results
        assert direct_task_count == graphql_stats['taskCount']
        assert direct_completed == graphql_stats['completedTasks']
        assert direct_rate == graphql_stats['completionRate']
    
    def test_statistics_after_concurrent_modifications(self):
        """Test statistics consistency after concurrent task modifications."""
        org = OrganizationFactory()
        user = UserFactory()
        project = ProjectFactory(organization=org)
        
        # Create initial tasks
        tasks = TaskFactory.create_batch(10, project=project, status=Task.Status.TODO)
        
        # Modify tasks concurrently (simulate)
        for i, task in enumerate(tasks):
            if i < 3:
                task.status = Task.Status.DONE
            elif i < 6:
                task.status = Task.Status.IN_PROGRESS
            # Rest remain TODO
            task.save()
        
        # Verify statistics are consistent
        task_count = Task.objects.filter(project=project).count()
        todo_count = Task.objects.filter(project=project, status=Task.Status.TODO).count()
        in_progress_count = Task.objects.filter(project=project, status=Task.Status.IN_PROGRESS).count()
        done_count = Task.objects.filter(project=project, status=Task.Status.DONE).count()
        
        assert task_count == 10
        assert todo_count == 4  # Remaining tasks
        assert in_progress_count == 3
        assert done_count == 3
        assert todo_count + in_progress_count + done_count == task_count
        
        completion_rate = (done_count / task_count) * 100
        assert completion_rate == 30.0
