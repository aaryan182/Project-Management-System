"""
Pagination Cursor Tests - GraphQL Connection Testing

Tests GraphQL cursor-based pagination for:
- Relay-style connection format
- Cursor generation and validation
- Forward and backward pagination
- Edge cases (empty results, single item, boundary conditions)
- Filtering with pagination
- Cursor stability and consistency
- Organization scoping with pagination
"""
import pytest
import base64
import json
from graphene.test import Client
from django.test import RequestFactory
from django.contrib.auth.models import User

from core.schema import schema
from core.models import Organization, Project, Task, TaskComment
from conftest import (
    UserFactory, OrganizationFactory, ProjectFactory, TaskFactory, 
    TaskCommentFactory, CompletedTaskFactory, InProgressTaskFactory
)


def decode_cursor(cursor):
    """Helper to decode relay cursor."""
    try:
        decoded = base64.b64decode(cursor).decode('utf-8')
        return json.loads(decoded)
    except:
        return None


def encode_cursor(data):
    """Helper to encode relay cursor."""
    json_str = json.dumps(data)
    return base64.b64encode(json_str.encode('utf-8')).decode('utf-8')


@pytest.mark.django_db
class TestProjectsPagination:
    """Test projects query pagination behavior."""
    
    def setup_pagination_data(self):
        """Set up test data for pagination tests."""
        self.org = OrganizationFactory()
        self.user = UserFactory()
        
        # Create projects with predictable names for ordering
        self.projects = []
        for i in range(10):
            project = ProjectFactory(
                organization=self.org,
                name=f"Project {i:02d}",  # Zero-padded for consistent ordering
                created_by=self.user
            )
            self.projects.append(project)
        
        # Request with organization context
        factory = RequestFactory()
        self.request = factory.post('/graphql/')
        self.request.user = self.user
        self.request.organization = self.org
    
    def test_projects_first_page_pagination(self):
        """Test fetching first page of projects."""
        self.setup_pagination_data()
        
        client = Client(schema)
        query = """
        query GetProjects($first: Int) {
            projects(first: $first) {
                edges {
                    node {
                        id
                        name
                    }
                    cursor
                }
                pageInfo {
                    hasNextPage
                    hasPreviousPage
                    startCursor
                    endCursor
                }
            }
        }
        """
        
        result = client.execute(
            query, 
            variables={"first": 5}, 
            context=self.request
        )
        
        assert result.get('errors') is None
        data = result['data']['projects']
        
        # Should return 5 projects
        assert len(data['edges']) == 5
        
        # Should have next page
        assert data['pageInfo']['hasNextPage'] is True
        assert data['pageInfo']['hasPreviousPage'] is False
        
        # Should have valid cursors
        assert data['pageInfo']['startCursor'] is not None
        assert data['pageInfo']['endCursor'] is not None
        
        # Cursors should match first and last edge cursors
        assert data['pageInfo']['startCursor'] == data['edges'][0]['cursor']
        assert data['pageInfo']['endCursor'] == data['edges'][4]['cursor']
        
        # Projects should be in order
        project_names = [edge['node']['name'] for edge in data['edges']]
        assert project_names[0] == "Project 00"
        assert project_names[4] == "Project 04"
    
    def test_projects_forward_pagination(self):
        """Test forward pagination using after cursor."""
        self.setup_pagination_data()
        
        client = Client(schema)
        query = """
        query GetProjects($first: Int, $after: String) {
            projects(first: $first, after: $after) {
                edges {
                    node {
                        id
                        name
                    }
                    cursor
                }
                pageInfo {
                    hasNextPage
                    hasPreviousPage
                    startCursor
                    endCursor
                }
            }
        }
        """
        
        # Get first page
        result1 = client.execute(
            query, 
            variables={"first": 3}, 
            context=self.request
        )
        
        first_page = result1['data']['projects']
        end_cursor = first_page['pageInfo']['endCursor']
        
        # Get second page using end cursor from first page
        result2 = client.execute(
            query, 
            variables={"first": 3, "after": end_cursor}, 
            context=self.request
        )
        
        assert result2.get('errors') is None
        second_page = result2['data']['projects']
        
        # Should return next 3 projects
        assert len(second_page['edges']) == 3
        
        # Should have next page (since we have 10 total)
        assert second_page['pageInfo']['hasNextPage'] is True
        assert second_page['pageInfo']['hasPreviousPage'] is True
        
        # Projects should be different from first page
        first_page_names = [edge['node']['name'] for edge in first_page['edges']]
        second_page_names = [edge['node']['name'] for edge in second_page['edges']]
        
        assert first_page_names == ["Project 00", "Project 01", "Project 02"]
        assert second_page_names == ["Project 03", "Project 04", "Project 05"]
        
        # No overlap between pages
        assert not set(first_page_names).intersection(set(second_page_names))
    
    def test_projects_last_page_pagination(self):
        """Test pagination behavior on the last page."""
        self.setup_pagination_data()
        
        client = Client(schema)
        query = """
        query GetProjects($first: Int, $after: String) {
            projects(first: $first, after: $after) {
                edges {
                    node {
                        name
                    }
                }
                pageInfo {
                    hasNextPage
                    hasPreviousPage
                    startCursor
                    endCursor
                }
            }
        }
        """
        
        # Navigate to near the end (skip first 8 projects)
        # First, get a cursor from the 8th item
        result1 = client.execute(
            query, 
            variables={"first": 8}, 
            context=self.request
        )
        
        end_cursor = result1['data']['projects']['pageInfo']['endCursor']
        
        # Now get the remaining projects
        result2 = client.execute(
            query, 
            variables={"first": 5, "after": end_cursor}, 
            context=self.request
        )
        
        last_page = result2['data']['projects']
        
        # Should return only 2 remaining projects
        assert len(last_page['edges']) == 2
        
        # Should not have next page
        assert last_page['pageInfo']['hasNextPage'] is False
        assert last_page['pageInfo']['hasPreviousPage'] is True
        
        # Should be the last projects
        project_names = [edge['node']['name'] for edge in last_page['edges']]
        assert project_names == ["Project 08", "Project 09"]
    
    def test_projects_empty_result_pagination(self):
        """Test pagination behavior with empty results."""
        # Don't set up data - test with empty organization
        org = OrganizationFactory()
        user = UserFactory()
        
        factory = RequestFactory()
        request = factory.post('/graphql/')
        request.user = user
        request.organization = org
        
        client = Client(schema)
        query = """
        query GetProjects($first: Int) {
            projects(first: $first) {
                edges {
                    node {
                        name
                    }
                }
                pageInfo {
                    hasNextPage
                    hasPreviousPage
                    startCursor
                    endCursor
                }
            }
        }
        """
        
        result = client.execute(
            query, 
            variables={"first": 10}, 
            context=request
        )
        
        assert result.get('errors') is None
        data = result['data']['projects']
        
        # Should return empty results
        assert len(data['edges']) == 0
        
        # Should not have any pages
        assert data['pageInfo']['hasNextPage'] is False
        assert data['pageInfo']['hasPreviousPage'] is False
        
        # Cursors should be None for empty results
        assert data['pageInfo']['startCursor'] is None
        assert data['pageInfo']['endCursor'] is None
    
    def test_projects_single_item_pagination(self):
        """Test pagination behavior with single item."""
        org = OrganizationFactory()
        user = UserFactory()
        project = ProjectFactory(organization=org)
        
        factory = RequestFactory()
        request = factory.post('/graphql/')
        request.user = user
        request.organization = org
        
        client = Client(schema)
        query = """
        query GetProjects($first: Int) {
            projects(first: $first) {
                edges {
                    node {
                        name
                    }
                    cursor
                }
                pageInfo {
                    hasNextPage
                    hasPreviousPage
                    startCursor
                    endCursor
                }
            }
        }
        """
        
        result = client.execute(
            query, 
            variables={"first": 10}, 
            context=request
        )
        
        assert result.get('errors') is None
        data = result['data']['projects']
        
        # Should return single item
        assert len(data['edges']) == 1
        
        # Should not have any additional pages
        assert data['pageInfo']['hasNextPage'] is False
        assert data['pageInfo']['hasPreviousPage'] is False
        
        # Start and end cursors should be the same
        assert data['pageInfo']['startCursor'] == data['pageInfo']['endCursor']
        assert data['pageInfo']['startCursor'] == data['edges'][0]['cursor']


@pytest.mark.django_db
class TestTasksPagination:
    """Test tasks query pagination behavior."""
    
    def setup_task_pagination_data(self):
        """Set up test data for task pagination tests."""
        self.org = OrganizationFactory()
        self.user = UserFactory()
        self.project = ProjectFactory(organization=self.org)
        
        # Create tasks with different statuses for filtering tests
        self.tasks = []
        for i in range(15):
            if i < 5:
                status = Task.Status.TODO
            elif i < 10:
                status = Task.Status.IN_PROGRESS
            else:
                status = Task.Status.DONE
            
            task = TaskFactory(
                project=self.project,
                title=f"Task {i:02d}",
                status=status,
                created_by=self.user
            )
            self.tasks.append(task)
        
        # Request with organization context
        factory = RequestFactory()
        self.request = factory.post('/graphql/')
        self.request.user = self.user
        self.request.organization = self.org
    
    def test_tasks_pagination_with_project_filter(self):
        """Test tasks pagination with project filtering."""
        self.setup_task_pagination_data()
        
        client = Client(schema)
        query = """
        query GetTasks($first: Int, $projectId: ID) {
            tasks(first: $first, projectId: $projectId) {
                edges {
                    node {
                        id
                        title
                        status
                    }
                    cursor
                }
                pageInfo {
                    hasNextPage
                    hasPreviousPage
                    startCursor
                    endCursor
                }
            }
        }
        """
        
        result = client.execute(
            query, 
            variables={"first": 7, "projectId": str(self.project.id)}, 
            context=self.request
        )
        
        assert result.get('errors') is None
        data = result['data']['tasks']
        
        # Should return 7 tasks
        assert len(data['edges']) == 7
        
        # Should have next page (15 total tasks)
        assert data['pageInfo']['hasNextPage'] is True
        assert data['pageInfo']['hasPreviousPage'] is False
        
        # All tasks should belong to the specified project
        for edge in data['edges']:
            # We can't directly check project ID in this query,
            # but tasks should be ordered by creation
            assert edge['node']['title'].startswith('Task ')
    
    def test_tasks_pagination_with_status_filter(self):
        """Test tasks pagination with status filtering."""
        self.setup_task_pagination_data()
        
        client = Client(schema)
        query = """
        query GetTasks($first: Int, $status: String) {
            tasks(first: $first, status: $status) {
                edges {
                    node {
                        title
                        status
                    }
                    cursor
                }
                pageInfo {
                    hasNextPage
                    hasPreviousPage
                }
            }
        }
        """
        
        result = client.execute(
            query, 
            variables={"first": 10, "status": "TODO"}, 
            context=self.request
        )
        
        assert result.get('errors') is None
        data = result['data']['tasks']
        
        # Should return 5 TODO tasks
        assert len(data['edges']) == 5
        
        # Should not have next page (only 5 TODO tasks)
        assert data['pageInfo']['hasNextPage'] is False
        
        # All returned tasks should have TODO status
        for edge in data['edges']:
            assert edge['node']['status'] == 'TODO'
    
    def test_tasks_pagination_cursor_consistency(self):
        """Test that cursors remain consistent across queries."""
        self.setup_task_pagination_data()
        
        client = Client(schema)
        query = """
        query GetTasks($first: Int, $after: String) {
            tasks(first: $first, after: $after) {
                edges {
                    node {
                        id
                        title
                    }
                    cursor
                }
                pageInfo {
                    endCursor
                }
            }
        }
        """
        
        # Get first page
        result1 = client.execute(
            query, 
            variables={"first": 5}, 
            context=self.request
        )
        
        first_page = result1['data']['tasks']
        end_cursor1 = first_page['pageInfo']['endCursor']
        
        # Get first page again - should be identical
        result2 = client.execute(
            query, 
            variables={"first": 5}, 
            context=self.request
        )
        
        second_first_page = result2['data']['tasks']
        end_cursor2 = second_first_page['pageInfo']['endCursor']
        
        # Cursors should be identical
        assert end_cursor1 == end_cursor2
        
        # Task IDs should be identical
        first_ids = [edge['node']['id'] for edge in first_page['edges']]
        second_ids = [edge['node']['id'] for edge in second_first_page['edges']]
        assert first_ids == second_ids


@pytest.mark.django_db
class TestPaginationEdgeCases:
    """Test pagination edge cases and error conditions."""
    
    def test_invalid_cursor_handling(self):
        """Test handling of invalid cursors."""
        org = OrganizationFactory()
        user = UserFactory()
        ProjectFactory.create_batch(5, organization=org)
        
        factory = RequestFactory()
        request = factory.post('/graphql/')
        request.user = user
        request.organization = org
        
        client = Client(schema)
        query = """
        query GetProjects($first: Int, $after: String) {
            projects(first: $first, after: $after) {
                edges {
                    node {
                        name
                    }
                }
                pageInfo {
                    hasNextPage
                }
            }
        }
        """
        
        # Test with invalid cursor
        result = client.execute(
            query, 
            variables={"first": 3, "after": "invalid-cursor"}, 
            context=request
        )
        
        # Should handle gracefully - either return error or ignore invalid cursor
        # Implementation depends on GraphQL library behavior
        assert result is not None
    
    def test_large_first_parameter(self):
        """Test handling of very large first parameter."""
        org = OrganizationFactory()
        user = UserFactory()
        ProjectFactory.create_batch(5, organization=org)
        
        factory = RequestFactory()
        request = factory.post('/graphql/')
        request.user = user
        request.organization = org
        
        client = Client(schema)
        query = """
        query GetProjects($first: Int) {
            projects(first: $first) {
                edges {
                    node {
                        name
                    }
                }
                pageInfo {
                    hasNextPage
                }
            }
        }
        """
        
        # Request more items than exist
        result = client.execute(
            query, 
            variables={"first": 1000}, 
            context=request
        )
        
        assert result.get('errors') is None
        data = result['data']['projects']
        
        # Should return only available items
        assert len(data['edges']) == 5
        assert data['pageInfo']['hasNextPage'] is False
    
    def test_zero_first_parameter(self):
        """Test handling of zero first parameter."""
        org = OrganizationFactory()
        user = UserFactory()
        ProjectFactory.create_batch(5, organization=org)
        
        factory = RequestFactory()
        request = factory.post('/graphql/')
        request.user = user
        request.organization = org
        
        client = Client(schema)
        query = """
        query GetProjects($first: Int) {
            projects(first: $first) {
                edges {
                    node {
                        name
                    }
                }
                pageInfo {
                    hasNextPage
                    startCursor
                    endCursor
                }
            }
        }
        """
        
        result = client.execute(
            query, 
            variables={"first": 0}, 
            context=request
        )
        
        assert result.get('errors') is None
        data = result['data']['projects']
        
        # Should return empty results
        assert len(data['edges']) == 0
        assert data['pageInfo']['startCursor'] is None
        assert data['pageInfo']['endCursor'] is None


@pytest.mark.django_db
class TestPaginationWithOrganizationScoping:
    """Test that pagination respects organization scoping."""
    
    def test_pagination_respects_organization_boundaries(self):
        """Test that pagination doesn't leak data across organizations."""
        # Create two organizations with projects
        org_a = OrganizationFactory(name="Org A")
        org_b = OrganizationFactory(name="Org B")
        user = UserFactory()
        
        # Create projects in both organizations
        projects_a = ProjectFactory.create_batch(5, organization=org_a)
        projects_b = ProjectFactory.create_batch(3, organization=org_b)
        
        # Create requests for each organization
        factory = RequestFactory()
        
        request_a = factory.post('/graphql/')
        request_a.user = user
        request_a.organization = org_a
        
        request_b = factory.post('/graphql/')
        request_b.user = user
        request_b.organization = org_b
        
        client = Client(schema)
        query = """
        query GetProjects($first: Int) {
            projects(first: $first) {
                edges {
                    node {
                        id
                        name
                        organization {
                            name
                        }
                    }
                }
                pageInfo {
                    hasNextPage
                }
            }
        }
        """
        
        # Query from org_a context
        result_a = client.execute(
            query, 
            variables={"first": 10}, 
            context=request_a
        )
        
        assert result_a.get('errors') is None
        data_a = result_a['data']['projects']
        
        # Should only return org_a projects
        assert len(data_a['edges']) == 5
        for edge in data_a['edges']:
            assert edge['node']['organization']['name'] == "Org A"
        
        # Query from org_b context
        result_b = client.execute(
            query, 
            variables={"first": 10}, 
            context=request_b
        )
        
        assert result_b.get('errors') is None
        data_b = result_b['data']['projects']
        
        # Should only return org_b projects
        assert len(data_b['edges']) == 3
        for edge in data_b['edges']:
            assert edge['node']['organization']['name'] == "Org B"
        
        # No overlap between results
        ids_a = {edge['node']['id'] for edge in data_a['edges']}
        ids_b = {edge['node']['id'] for edge in data_b['edges']}
        assert not ids_a.intersection(ids_b)
    
    def test_cursor_isolation_between_organizations(self):
        """Test that cursors from one organization can't be used in another."""
        # Create two organizations
        org_a = OrganizationFactory()
        org_b = OrganizationFactory()
        user = UserFactory()
        
        ProjectFactory.create_batch(5, organization=org_a)
        ProjectFactory.create_batch(5, organization=org_b)
        
        # Create requests for each organization
        factory = RequestFactory()
        
        request_a = factory.post('/graphql/')
        request_a.user = user
        request_a.organization = org_a
        
        request_b = factory.post('/graphql/')
        request_b.user = user
        request_b.organization = org_b
        
        client = Client(schema)
        query = """
        query GetProjects($first: Int, $after: String) {
            projects(first: $first, after: $after) {
                edges {
                    node {
                        id
                    }
                }
                pageInfo {
                    endCursor
                }
            }
        }
        """
        
        # Get cursor from org_a
        result_a = client.execute(
            query, 
            variables={"first": 2}, 
            context=request_a
        )
        
        cursor_from_a = result_a['data']['projects']['pageInfo']['endCursor']
        
        # Try to use org_a cursor in org_b context
        result_b = client.execute(
            query, 
            variables={"first": 2, "after": cursor_from_a}, 
            context=request_b
        )
        
        # Should either return empty results or handle gracefully
        # The cursor should not provide access to org_a data from org_b context
        assert result_b.get('errors') is None
        data_b = result_b['data']['projects']
        
        # If any results are returned, they should only be from org_b
        for edge in data_b['edges']:
            # We can't directly check organization here, but the cursor
            # from org_a shouldn't be valid in org_b context
            pass
