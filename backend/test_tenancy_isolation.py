"""
Tenancy Isolation Tests - Multi-Tenant Security Testing

Tests that organizations cannot access each other's data through:
- GraphQL queries and mutations
- Direct model access
- Cross-organization data leakage prevention
- Organization scoping enforcement
- Permission boundary validation
"""
import pytest
from django.contrib.auth.models import User
from graphene.test import Client
from django.test import RequestFactory

from core.schema import schema
from core.models import Organization, Project, Task, TaskComment
from core.middleware import get_org_context, assert_in_org
from conftest import (
    UserFactory, OrganizationFactory, ProjectFactory, TaskFactory, 
    TaskCommentFactory, CompletedTaskFactory
)


@pytest.mark.django_db
class TestOrganizationDataIsolation:
    """Test that organizations cannot access each other's data at the model level."""
    
    def test_projects_isolated_by_organization(self):
        """Test that projects are isolated by organization."""
        org_a = OrganizationFactory(name="Organization A")
        org_b = OrganizationFactory(name="Organization B")
        
        project_a = ProjectFactory(organization=org_a, name="Project A")
        project_b = ProjectFactory(organization=org_b, name="Project B")
        
        # Organization A should only see its projects
        org_a_projects = Project.objects.filter(organization=org_a)
        assert project_a in org_a_projects
        assert project_b not in org_a_projects
        assert org_a_projects.count() == 1
        
        # Organization B should only see its projects
        org_b_projects = Project.objects.filter(organization=org_b)
        assert project_b in org_b_projects
        assert project_a not in org_b_projects
        assert org_b_projects.count() == 1
    
    def test_tasks_isolated_through_project_organization(self):
        """Test that tasks are isolated through their project's organization."""
        org_a = OrganizationFactory(name="Organization A")
        org_b = OrganizationFactory(name="Organization B")
        
        project_a = ProjectFactory(organization=org_a)
        project_b = ProjectFactory(organization=org_b)
        
        task_a = TaskFactory(project=project_a, title="Task A")
        task_b = TaskFactory(project=project_b, title="Task B")
        
        # Tasks should be isolated by their project's organization
        org_a_tasks = Task.objects.filter(project__organization=org_a)
        assert task_a in org_a_tasks
        assert task_b not in org_a_tasks
        assert org_a_tasks.count() == 1
        
        org_b_tasks = Task.objects.filter(project__organization=org_b)
        assert task_b in org_b_tasks
        assert task_a not in org_b_tasks
        assert org_b_tasks.count() == 1
    
    def test_comments_isolated_through_task_organization(self):
        """Test that comments are isolated through their task's organization."""
        org_a = OrganizationFactory(name="Organization A")
        org_b = OrganizationFactory(name="Organization B")
        
        project_a = ProjectFactory(organization=org_a)
        project_b = ProjectFactory(organization=org_b)
        
        task_a = TaskFactory(project=project_a)
        task_b = TaskFactory(project=project_b)
        
        comment_a = TaskCommentFactory(task=task_a, content="Comment A")
        comment_b = TaskCommentFactory(task=task_b, content="Comment B")
        
        # Comments should be isolated by their task's organization
        org_a_comments = TaskComment.objects.filter(task__project__organization=org_a)
        assert comment_a in org_a_comments
        assert comment_b not in org_a_comments
        assert org_a_comments.count() == 1
        
        org_b_comments = TaskComment.objects.filter(task__project__organization=org_b)
        assert comment_b in org_b_comments
        assert comment_a not in org_b_comments
        assert org_b_comments.count() == 1
    
    def test_cross_organization_project_access_denied(self):
        """Test that projects from other organizations are not accessible."""
        org_a = OrganizationFactory()
        org_b = OrganizationFactory()
        
        project_a = ProjectFactory(organization=org_a)
        project_b = ProjectFactory(organization=org_b)
        
        # Trying to access project_b from org_a context should return empty
        cross_org_access = Project.objects.filter(
            organization=org_a,
            id=project_b.id
        )
        assert cross_org_access.count() == 0
    
    def test_cross_organization_task_access_denied(self):
        """Test that tasks from other organizations are not accessible."""
        org_a = OrganizationFactory()
        org_b = OrganizationFactory()
        
        project_a = ProjectFactory(organization=org_a)
        project_b = ProjectFactory(organization=org_b)
        
        task_a = TaskFactory(project=project_a)
        task_b = TaskFactory(project=project_b)
        
        # Trying to access task_b from org_a context should return empty
        cross_org_tasks = Task.objects.filter(
            project__organization=org_a,
            id=task_b.id
        )
        assert cross_org_tasks.count() == 0


@pytest.mark.django_db
class TestOrganizationMiddlewareIsolation:
    """Test organization middleware enforces proper isolation."""
    
    def test_assert_in_org_filters_projects_correctly(self):
        """Test that assert_in_org helper filters projects correctly."""
        org_a = OrganizationFactory()
        org_b = OrganizationFactory()
        
        project_a = ProjectFactory(organization=org_a)
        project_b = ProjectFactory(organization=org_b)
        
        # Test filtering with org_a context
        all_projects = Project.objects.all()
        org_a_filtered = assert_in_org(all_projects, org_a)
        
        assert project_a in org_a_filtered
        assert project_b not in org_a_filtered
        assert org_a_filtered.count() == 1
        
        # Test filtering with org_b context
        org_b_filtered = assert_in_org(all_projects, org_b)
        
        assert project_b in org_b_filtered
        assert project_a not in org_b_filtered
        assert org_b_filtered.count() == 1
    
    def test_assert_in_org_filters_tasks_correctly(self):
        """Test that assert_in_org helper filters tasks correctly."""
        org_a = OrganizationFactory()
        org_b = OrganizationFactory()
        
        project_a = ProjectFactory(organization=org_a)
        project_b = ProjectFactory(organization=org_b)
        
        task_a = TaskFactory(project=project_a)
        task_b = TaskFactory(project=project_b)
        
        # Test filtering with org_a context
        all_tasks = Task.objects.all()
        org_a_tasks = assert_in_org(all_tasks, org_a)
        
        assert task_a in org_a_tasks
        assert task_b not in org_a_tasks
        assert org_a_tasks.count() == 1
    
    def test_assert_in_org_filters_comments_correctly(self):
        """Test that assert_in_org helper filters comments correctly."""
        org_a = OrganizationFactory()
        org_b = OrganizationFactory()
        
        project_a = ProjectFactory(organization=org_a)
        project_b = ProjectFactory(organization=org_b)
        
        task_a = TaskFactory(project=project_a)
        task_b = TaskFactory(project=project_b)
        
        comment_a = TaskCommentFactory(task=task_a)
        comment_b = TaskCommentFactory(task=task_b)
        
        # Test filtering with org_a context
        all_comments = TaskComment.objects.all()
        org_a_comments = assert_in_org(all_comments, org_a)
        
        assert comment_a in org_a_comments
        assert comment_b not in org_a_comments
        assert org_a_comments.count() == 1
    
    def test_assert_in_org_returns_empty_for_unrelated_models(self):
        """Test that assert_in_org returns empty queryset for unrelated models."""
        org = OrganizationFactory()
        users = User.objects.all()
        
        # User model has no organization relationship
        filtered_users = assert_in_org(users, org)
        assert filtered_users.count() == 0


@pytest.mark.django_db
class TestGraphQLTenancyIsolation:
    """Test GraphQL API enforces tenancy isolation."""
    
    def setup_multi_tenant_data(self):
        """Set up test data for multiple organizations."""
        # Create two organizations with complete data hierarchies
        self.org_a = OrganizationFactory(name="Org A", slug="org-a")
        self.org_b = OrganizationFactory(name="Org B", slug="org-b")
        
        # Projects
        self.project_a = ProjectFactory(organization=self.org_a, name="Project A")
        self.project_b = ProjectFactory(organization=self.org_b, name="Project B")
        
        # Tasks
        self.task_a = TaskFactory(project=self.project_a, title="Task A")
        self.task_b = TaskFactory(project=self.project_b, title="Task B")
        
        # Comments
        self.comment_a = TaskCommentFactory(task=self.task_a, content="Comment A")
        self.comment_b = TaskCommentFactory(task=self.task_b, content="Comment B")
        
        # Users
        self.user = UserFactory()
        
        # Request factory for creating requests
        self.factory = RequestFactory()
    
    def create_org_request(self, organization):
        """Create a request with organization context."""
        request = self.factory.post('/graphql/')
        request.user = self.user
        request.organization = organization
        return request
    
    def test_projects_query_respects_organization_context(self):
        """Test that projects query only returns projects from the request organization."""
        self.setup_multi_tenant_data()
        
        client = Client(schema)
        query = """
        query {
            projects(first: 10) {
                edges {
                    node {
                        id
                        name
                        organization {
                            id
                            name
                        }
                    }
                }
            }
        }
        """
        
        # Query with org_a context
        request_a = self.create_org_request(self.org_a)
        result_a = client.execute(query, context=request_a)
        
        assert result_a.get('errors') is None
        projects_a = result_a['data']['projects']['edges']
        assert len(projects_a) == 1
        assert projects_a[0]['node']['name'] == "Project A"
        assert projects_a[0]['node']['organization']['name'] == "Org A"
        
        # Query with org_b context
        request_b = self.create_org_request(self.org_b)
        result_b = client.execute(query, context=request_b)
        
        assert result_b.get('errors') is None
        projects_b = result_b['data']['projects']['edges']
        assert len(projects_b) == 1
        assert projects_b[0]['node']['name'] == "Project B"
        assert projects_b[0]['node']['organization']['name'] == "Org B"
    
    def test_single_project_query_respects_organization_context(self):
        """Test that single project query respects organization context."""
        self.setup_multi_tenant_data()
        
        client = Client(schema)
        query = """
        query GetProject($id: ID!) {
            project(id: $id) {
                id
                name
                organization {
                    name
                }
            }
        }
        """
        
        # Try to access project_b from org_a context
        request_a = self.create_org_request(self.org_a)
        result = client.execute(
            query, 
            variables={"id": str(self.project_b.id)}, 
            context=request_a
        )
        
        assert result.get('errors') is None
        assert result['data']['project'] is None  # Should not be accessible
        
        # Access project_a from org_a context should work
        result = client.execute(
            query, 
            variables={"id": str(self.project_a.id)}, 
            context=request_a
        )
        
        assert result.get('errors') is None
        assert result['data']['project'] is not None
        assert result['data']['project']['name'] == "Project A"
    
    def test_tasks_query_respects_organization_context(self):
        """Test that tasks query only returns tasks from the request organization."""
        self.setup_multi_tenant_data()
        
        client = Client(schema)
        query = """
        query {
            tasks(first: 10) {
                edges {
                    node {
                        id
                        title
                        project {
                            name
                            organization {
                                name
                            }
                        }
                    }
                }
            }
        }
        """
        
        # Query with org_a context
        request_a = self.create_org_request(self.org_a)
        result_a = client.execute(query, context=request_a)
        
        assert result_a.get('errors') is None
        tasks_a = result_a['data']['tasks']['edges']
        assert len(tasks_a) == 1
        assert tasks_a[0]['node']['title'] == "Task A"
        assert tasks_a[0]['node']['project']['organization']['name'] == "Org A"
    
    def test_create_project_mutation_enforces_organization_context(self):
        """Test that create project mutation enforces organization context."""
        self.setup_multi_tenant_data()
        
        client = Client(schema)
        mutation = """
        mutation CreateProject($input: ProjectInput!) {
            createProject(input: $input) {
                project {
                    id
                    name
                    organization {
                        id
                        name
                    }
                }
                errors {
                    code
                    message
                    field
                }
            }
        }
        """
        
        # Try to create project for org_b while in org_a context
        request_a = self.create_org_request(self.org_a)
        input_data = {
            "organizationId": str(self.org_b.id),
            "name": "Cross Org Project",
            "description": "This should fail"
        }
        
        result = client.execute(
            mutation, 
            variables={"input": input_data}, 
            context=request_a
        )
        
        assert result.get('errors') is None
        assert result['data']['createProject']['project'] is None
        assert len(result['data']['createProject']['errors']) > 0
        assert result['data']['createProject']['errors'][0]['code'] == 'FORBIDDEN'
        assert 'different organization' in result['data']['createProject']['errors'][0]['message']
    
    def test_create_task_mutation_enforces_organization_context(self):
        """Test that create task mutation enforces organization context."""
        self.setup_multi_tenant_data()
        
        client = Client(schema)
        mutation = """
        mutation CreateTask($input: TaskInput!) {
            createTask(input: $input) {
                task {
                    id
                    title
                }
                errors {
                    code
                    message
                    field
                }
            }
        }
        """
        
        # Try to create task for project_b while in org_a context
        request_a = self.create_org_request(self.org_a)
        input_data = {
            "projectId": str(self.project_b.id),
            "title": "Cross Org Task",
            "description": "This should fail"
        }
        
        result = client.execute(
            mutation, 
            variables={"input": input_data}, 
            context=request_a
        )
        
        assert result.get('errors') is None
        assert result['data']['createTask']['task'] is None
        assert len(result['data']['createTask']['errors']) > 0
        assert result['data']['createTask']['errors'][0]['code'] == 'FORBIDDEN'
        assert 'not found or not accessible' in result['data']['createTask']['errors'][0]['message']
    
    def test_add_comment_mutation_enforces_organization_context(self):
        """Test that add comment mutation enforces organization context."""
        self.setup_multi_tenant_data()
        
        client = Client(schema)
        mutation = """
        mutation AddTaskComment($input: TaskCommentInput!) {
            addTaskComment(input: $input) {
                comment {
                    id
                    content
                }
                errors {
                    code
                    message
                    field
                }
            }
        }
        """
        
        # Try to add comment to task_b while in org_a context
        request_a = self.create_org_request(self.org_a)
        input_data = {
            "taskId": str(self.task_b.id),
            "content": "Cross org comment"
        }
        
        result = client.execute(
            mutation, 
            variables={"input": input_data}, 
            context=request_a
        )
        
        assert result.get('errors') is None
        assert result['data']['addTaskComment']['comment'] is None
        assert len(result['data']['addTaskComment']['errors']) > 0
        assert result['data']['addTaskComment']['errors'][0]['code'] == 'FORBIDDEN'
        assert 'not found or not accessible' in result['data']['addTaskComment']['errors'][0]['message']


@pytest.mark.django_db
class TestTenancyBoundaryValidation:
    """Test tenancy boundary validation in complex scenarios."""
    
    def test_multi_organization_users_isolation(self):
        """Test that users can be associated with multiple orgs but data stays isolated."""
        # Create shared user
        shared_user = UserFactory()
        
        # Create two organizations
        org_a = OrganizationFactory(name="Org A")
        org_b = OrganizationFactory(name="Org B")
        
        # User creates projects in both organizations
        project_a = ProjectFactory(organization=org_a, created_by=shared_user)
        project_b = ProjectFactory(organization=org_b, created_by=shared_user)
        
        # User creates tasks in both organizations
        task_a = TaskFactory(project=project_a, created_by=shared_user, assigned_to=shared_user)
        task_b = TaskFactory(project=project_b, created_by=shared_user, assigned_to=shared_user)
        
        # When querying from org_a context, should only see org_a data
        org_a_projects = Project.objects.filter(organization=org_a, created_by=shared_user)
        assert project_a in org_a_projects
        assert project_b not in org_a_projects
        assert org_a_projects.count() == 1
        
        org_a_tasks = Task.objects.filter(project__organization=org_a, created_by=shared_user)
        assert task_a in org_a_tasks
        assert task_b not in org_a_tasks
        assert org_a_tasks.count() == 1
    
    def test_organization_deactivation_isolation(self):
        """Test that deactivated organizations don't leak data."""
        org_a = OrganizationFactory(is_active=True)
        org_b = OrganizationFactory(is_active=False)  # Deactivated
        
        project_a = ProjectFactory(organization=org_a)
        project_b = ProjectFactory(organization=org_b)
        
        # Active organization queries should not include deactivated org data
        active_org_projects = Project.objects.filter(organization__is_active=True)
        assert project_a in active_org_projects
        assert project_b not in active_org_projects
    
    def test_cross_organization_reference_prevention(self):
        """Test that references across organizations are prevented."""
        org_a = OrganizationFactory()
        org_b = OrganizationFactory()
        
        project_a = ProjectFactory(organization=org_a)
        project_b = ProjectFactory(organization=org_b)
        
        # Attempting to create a task in project_a but referencing data from org_b
        # should be prevented at the application level
        
        # This test validates that our middleware prevents such cross-references
        all_projects = Project.objects.all()
        org_a_filtered = assert_in_org(all_projects, org_a)
        
        # Only org_a project should be accessible
        assert project_a in org_a_filtered
        assert project_b not in org_a_filtered
    
    def test_organization_slug_based_isolation(self):
        """Test that organization slug-based routing maintains isolation."""
        org_a = OrganizationFactory(slug="company-a")
        org_b = OrganizationFactory(slug="company-b")
        
        project_a = ProjectFactory(organization=org_a)
        project_b = ProjectFactory(organization=org_b)
        
        # Simulate slug-based organization resolution
        slug_a_org = Organization.objects.get(slug="company-a")
        slug_b_org = Organization.objects.get(slug="company-b")
        
        assert slug_a_org == org_a
        assert slug_b_org == org_b
        
        # Projects should be isolated by slug-resolved organization
        slug_a_projects = Project.objects.filter(organization=slug_a_org)
        assert project_a in slug_a_projects
        assert project_b not in slug_a_projects
    
    def test_deep_hierarchy_isolation(self):
        """Test isolation in deep object hierarchies."""
        # Create two complete hierarchies
        org_a = OrganizationFactory(name="Org A")
        org_b = OrganizationFactory(name="Org B")
        
        # Org A hierarchy
        project_a1 = ProjectFactory(organization=org_a, name="Project A1")
        project_a2 = ProjectFactory(organization=org_a, name="Project A2")
        task_a1 = TaskFactory(project=project_a1, title="Task A1")
        task_a2 = TaskFactory(project=project_a2, title="Task A2")
        comment_a1 = TaskCommentFactory(task=task_a1, content="Comment A1")
        comment_a2 = TaskCommentFactory(task=task_a2, content="Comment A2")
        
        # Org B hierarchy
        project_b1 = ProjectFactory(organization=org_b, name="Project B1")
        task_b1 = TaskFactory(project=project_b1, title="Task B1")
        comment_b1 = TaskCommentFactory(task=task_b1, content="Comment B1")
        
        # Test that all levels respect organization boundaries
        org_a_projects = Project.objects.filter(organization=org_a)
        assert org_a_projects.count() == 2
        assert project_a1 in org_a_projects
        assert project_a2 in org_a_projects
        assert project_b1 not in org_a_projects
        
        org_a_tasks = Task.objects.filter(project__organization=org_a)
        assert org_a_tasks.count() == 2
        assert task_a1 in org_a_tasks
        assert task_a2 in org_a_tasks
        assert task_b1 not in org_a_tasks
        
        org_a_comments = TaskComment.objects.filter(task__project__organization=org_a)
        assert org_a_comments.count() == 2
        assert comment_a1 in org_a_comments
        assert comment_a2 in org_a_comments
        assert comment_b1 not in org_a_comments
    
    def test_statistics_isolation(self):
        """Test that project statistics respect organization boundaries."""
        org_a = OrganizationFactory()
        org_b = OrganizationFactory()
        
        project_a = ProjectFactory(organization=org_a)
        project_b = ProjectFactory(organization=org_b)
        
        # Create tasks for each project
        TaskFactory.create_batch(3, project=project_a, status=Task.Status.TODO)
        CompletedTaskFactory.create_batch(2, project=project_a)
        
        TaskFactory.create_batch(5, project=project_b, status=Task.Status.TODO)
        CompletedTaskFactory.create_batch(1, project=project_b)
        
        # Statistics should be isolated by organization
        org_a_tasks = Task.objects.filter(project__organization=org_a)
        org_a_completed = org_a_tasks.filter(status=Task.Status.DONE).count()
        assert org_a_tasks.count() == 5  # 3 TODO + 2 DONE
        assert org_a_completed == 2
        
        org_b_tasks = Task.objects.filter(project__organization=org_b)
        org_b_completed = org_b_tasks.filter(status=Task.Status.DONE).count()
        assert org_b_tasks.count() == 6  # 5 TODO + 1 DONE
        assert org_b_completed == 1
        
        # Cross-organization statistics should not interfere
        assert org_a_tasks.count() != org_b_tasks.count()
        assert org_a_completed != org_b_completed
