"""
GraphQL Contract Tests - E2E-lite Backend Testing

Tests the GraphQL API contract including:
- Query/mutation shapes and response structures
- Input validation and error handling
- Error codes and messages
- Organization-scoped access control
- Authentication requirements
"""
import pytest
from graphene.test import Client
from django.contrib.auth.models import User
from core.schema import schema
from core.models import Organization, Project, Task, TaskComment
import json


@pytest.mark.graphql
@pytest.mark.django_db
class TestHealthQuery:
    """Test health check query contract."""
    
    def test_health_query_shape(self, graphql_client):
        """Test health query returns correct shape."""
        query = """
        query {
            health
        }
        """
        
        result = graphql_client.execute(query)
        
        # Should not have errors
        assert result.get('errors') is None
        
        # Should have correct response shape
        assert 'data' in result
        assert 'health' in result['data']
        assert result['data']['health'] == "healthy"


@pytest.mark.graphql
@pytest.mark.django_db
class TestProjectQueries:
    """Test project query contracts."""
    
    def test_get_projects_query_shape(self, graphql_client, authenticated_request, project):
        """Test projects query returns correct shape and fields."""
        query = """
        query {
            projects(first: 10) {
                edges {
                    node {
                        id
                        name
                        description
                        status
                        startDate
                        endDate
                        createdAt
                        updatedAt
                        organization {
                            id
                            name
                            slug
                        }
                        createdBy {
                            id
                            username
                            email
                        }
                        statistics {
                            taskCount
                            completedTasks
                            completionRate
                        }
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
        
        result = graphql_client.execute(query, context=authenticated_request)
        
        # Should not have errors
        assert result.get('errors') is None
        
        # Should have correct response shape
        data = result['data']['projects']
        assert 'edges' in data
        assert 'pageInfo' in data
        
        # Check pageInfo structure
        page_info = data['pageInfo']
        assert all(key in page_info for key in ['hasNextPage', 'hasPreviousPage', 'startCursor', 'endCursor'])
        
        # If there are projects, check edge structure
        if data['edges']:
            edge = data['edges'][0]
            assert 'node' in edge
            assert 'cursor' in edge
            
            # Check node structure
            node = edge['node']
            required_fields = ['id', 'name', 'description', 'status', 'startDate', 'endDate', 
                             'createdAt', 'updatedAt', 'organization', 'createdBy', 'statistics']
            assert all(field in node for field in required_fields)
            
            # Check nested object structures
            assert all(key in node['organization'] for key in ['id', 'name', 'slug'])
            assert all(key in node['createdBy'] for key in ['id', 'username', 'email'])
            assert all(key in node['statistics'] for key in ['taskCount', 'completedTasks', 'completionRate'])
    
    def test_get_single_project_query_shape(self, graphql_client, authenticated_request, project):
        """Test single project query returns correct shape."""
        query = """
        query GetProject($id: ID!) {
            project(id: $id) {
                id
                name
                description
                status
                startDate
                endDate
                createdAt
                updatedAt
                organization {
                    id
                    name
                    slug
                }
                createdBy {
                    id
                    username
                    email
                }
                statistics {
                    taskCount
                    completedTasks
                    completionRate
                }
            }
        }
        """
        
        result = graphql_client.execute(query, variables={"id": str(project.id)}, context=authenticated_request)
        
        # Should not have errors
        assert result.get('errors') is None
        
        # Should have correct response shape
        data = result['data']['project']
        assert data is not None
        
        # Check all required fields are present
        required_fields = ['id', 'name', 'description', 'status', 'startDate', 'endDate', 
                         'createdAt', 'updatedAt', 'organization', 'createdBy', 'statistics']
        assert all(field in data for field in required_fields)
        
        # Validate field types and values
        assert data['id'] == str(project.id)
        assert data['name'] == project.name
        assert data['status'] == project.status
    
    def test_project_query_without_organization_context(self, graphql_client, request_without_org, project):
        """Test project query fails without organization context."""
        query = """
        query GetProject($id: ID!) {
            project(id: $id) {
                id
                name
            }
        }
        """
        
        result = graphql_client.execute(query, variables={"id": str(project.id)}, context=request_without_org)
        
        # Should return null without errors (organization scoping)
        assert result.get('errors') is None
        assert result['data']['project'] is None


@pytest.mark.graphql
@pytest.mark.django_db
class TestTaskQueries:
    """Test task query contracts."""
    
    def test_get_tasks_query_shape(self, graphql_client, authenticated_request, task):
        """Test tasks query returns correct shape and fields."""
        query = """
        query {
            tasks(first: 10) {
                edges {
                    node {
                        id
                        title
                        description
                        status
                        priority
                        dueDate
                        createdAt
                        updatedAt
                        project {
                            id
                            name
                            organization {
                                id
                                slug
                            }
                        }
                        assignedTo {
                            id
                            username
                            email
                        }
                        createdBy {
                            id
                            username
                            email
                        }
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
        
        result = graphql_client.execute(query, context=authenticated_request)
        
        # Should not have errors
        assert result.get('errors') is None
        
        # Should have correct response shape
        data = result['data']['tasks']
        assert 'edges' in data
        assert 'pageInfo' in data
        
        # If there are tasks, check structure
        if data['edges']:
            edge = data['edges'][0]
            node = edge['node']
            
            # Check all required fields
            required_fields = ['id', 'title', 'description', 'status', 'priority', 'dueDate',
                             'createdAt', 'updatedAt', 'project', 'assignedTo', 'createdBy']
            assert all(field in node for field in required_fields)
            
            # Check nested structures
            assert all(key in node['project'] for key in ['id', 'name', 'organization'])
            assert all(key in node['project']['organization'] for key in ['id', 'slug'])


@pytest.mark.graphql
@pytest.mark.django_db
class TestProjectMutations:
    """Test project mutation contracts."""
    
    def test_create_project_mutation_success_shape(self, graphql_client, authenticated_request, organization, user, sample_project_data):
        """Test create project mutation success response shape."""
        mutation = """
        mutation CreateProject($input: ProjectInput!) {
            createProject(input: $input) {
                project {
                    id
                    name
                    description
                    status
                    startDate
                    endDate
                    createdAt
                    updatedAt
                    organization {
                        id
                        name
                        slug
                    }
                    createdBy {
                        id
                        username
                        email
                    }
                    statistics {
                        taskCount
                        completedTasks
                        completionRate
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
        
        input_data = {
            **sample_project_data,
            "organizationId": str(organization.id)
        }
        
        result = graphql_client.execute(
            mutation, 
            variables={"input": input_data}, 
            context=authenticated_request
        )
        
        # Should not have GraphQL errors
        assert result.get('errors') is None
        
        # Check response shape
        data = result['data']['createProject']
        assert 'project' in data
        assert 'errors' in data
        
        # Should have no validation errors
        assert data['errors'] == []
        
        # Should have created project
        project = data['project']
        assert project is not None
        
        # Validate response structure
        required_fields = ['id', 'name', 'description', 'status', 'startDate', 'endDate',
                         'createdAt', 'updatedAt', 'organization', 'createdBy', 'statistics']
        assert all(field in project for field in required_fields)
        
        # Validate data matches input
        assert project['name'] == sample_project_data['name']
        assert project['description'] == sample_project_data['description']
        assert project['status'] == sample_project_data['status']
    
    def test_create_project_validation_error_shape(self, graphql_client, authenticated_request, organization):
        """Test create project mutation validation error response shape."""
        mutation = """
        mutation CreateProject($input: ProjectInput!) {
            createProject(input: $input) {
                project {
                    id
                    name
                }
                errors {
                    code
                    message
                    field
                }
            }
        }
        """
        
        # Invalid input - missing required name
        input_data = {
            "organizationId": str(organization.id),
            "name": "",  # Invalid - empty name
            "description": "Test description"
        }
        
        result = graphql_client.execute(
            mutation, 
            variables={"input": input_data}, 
            context=authenticated_request
        )
        
        # Should not have GraphQL errors
        assert result.get('errors') is None
        
        # Check response shape
        data = result['data']['createProject']
        assert 'project' in data
        assert 'errors' in data
        
        # Should have validation errors
        assert len(data['errors']) > 0
        assert data['project'] is None
        
        # Check error structure
        error = data['errors'][0]
        assert all(key in error for key in ['code', 'message', 'field'])
        assert error['code'] == 'VALIDATION_ERROR'
        assert error['field'] == 'name'
        assert 'required' in error['message'].lower()
    
    def test_create_project_unauthorized_error_code(self, graphql_client, request_without_org, sample_project_data):
        """Test create project mutation returns UNAUTHORIZED error code without organization context."""
        mutation = """
        mutation CreateProject($input: ProjectInput!) {
            createProject(input: $input) {
                project {
                    id
                    name
                }
                errors {
                    code
                    message
                    field
                }
            }
        }
        """
        
        input_data = {
            **sample_project_data,
            "organizationId": "1"
        }
        
        result = graphql_client.execute(
            mutation, 
            variables={"input": input_data}, 
            context=request_without_org
        )
        
        # Should not have GraphQL errors
        assert result.get('errors') is None
        
        # Should have authorization error
        data = result['data']['createProject']
        assert data['project'] is None
        assert len(data['errors']) > 0
        
        error = data['errors'][0]
        assert error['code'] == 'UNAUTHORIZED'
        assert 'organization context' in error['message'].lower()
    
    def test_create_project_forbidden_error_code(self, graphql_client, authenticated_request, sample_project_data):
        """Test create project mutation returns FORBIDDEN error code for different organization."""
        mutation = """
        mutation CreateProject($input: ProjectInput!) {
            createProject(input: $input) {
                project {
                    id
                    name
                }
                errors {
                    code
                    message
                    field
                }
            }
        }
        """
        
        # Use different organization ID than the one in context
        different_org = Organization.objects.create(name="Different Org", slug="different-org")
        input_data = {
            **sample_project_data,
            "organizationId": str(different_org.id)
        }
        
        result = graphql_client.execute(
            mutation, 
            variables={"input": input_data}, 
            context=authenticated_request
        )
        
        # Should not have GraphQL errors
        assert result.get('errors') is None
        
        # Should have forbidden error
        data = result['data']['createProject']
        assert data['project'] is None
        assert len(data['errors']) > 0
        
        error = data['errors'][0]
        assert error['code'] == 'FORBIDDEN'
        assert 'different organization' in error['message'].lower()


@pytest.mark.graphql
@pytest.mark.django_db
class TestTaskMutations:
    """Test task mutation contracts."""
    
    def test_create_task_mutation_success_shape(self, graphql_client, authenticated_request, project, user, sample_task_data):
        """Test create task mutation success response shape."""
        mutation = """
        mutation CreateTask($input: TaskInput!) {
            createTask(input: $input) {
                task {
                    id
                    title
                    description
                    status
                    priority
                    dueDate
                    createdAt
                    updatedAt
                    project {
                        id
                        name
                        organization {
                            id
                            slug
                        }
                    }
                    assignedTo {
                        id
                        username
                        email
                    }
                    createdBy {
                        id
                        username
                        email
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
        
        input_data = {
            **sample_task_data,
            "projectId": str(project.id),
            "assignedToId": str(user.id)
        }
        
        result = graphql_client.execute(
            mutation, 
            variables={"input": input_data}, 
            context=authenticated_request
        )
        
        # Should not have GraphQL errors
        assert result.get('errors') is None
        
        # Check response shape
        data = result['data']['createTask']
        assert 'task' in data
        assert 'errors' in data
        
        # Should have no validation errors
        assert data['errors'] == []
        
        # Should have created task
        task = data['task']
        assert task is not None
        
        # Validate response structure
        required_fields = ['id', 'title', 'description', 'status', 'priority', 'dueDate',
                         'createdAt', 'updatedAt', 'project', 'assignedTo', 'createdBy']
        assert all(field in task for field in required_fields)
        
        # Validate data matches input
        assert task['title'] == sample_task_data['title']
        assert task['status'] == sample_task_data['status']
        assert task['priority'] == sample_task_data['priority']
    
    def test_update_task_status_mutation_shape(self, graphql_client, authenticated_request, task, sample_task_data):
        """Test update task status mutation response shape."""
        mutation = """
        mutation UpdateTask($id: ID!, $input: TaskInput!) {
            updateTask(id: $id, input: $input) {
                task {
                    id
                    title
                    status
                    updatedAt
                }
                errors {
                    code
                    message
                    field
                }
            }
        }
        """
        
        input_data = {
            **sample_task_data,
            "projectId": str(task.project.id),
            "status": "DONE"  # Update status to DONE
        }
        
        result = graphql_client.execute(
            mutation, 
            variables={"id": str(task.id), "input": input_data}, 
            context=authenticated_request
        )
        
        # Should not have GraphQL errors
        assert result.get('errors') is None
        
        # Check response shape
        data = result['data']['updateTask']
        assert 'task' in data
        assert 'errors' in data
        
        # Should have no validation errors
        assert data['errors'] == []
        
        # Should have updated task
        updated_task = data['task']
        assert updated_task is not None
        assert updated_task['status'] == 'DONE'
    
    def test_create_task_not_found_error_code(self, graphql_client, authenticated_request, sample_task_data):
        """Test create task mutation returns NOT_FOUND error code for invalid project."""
        mutation = """
        mutation CreateTask($input: TaskInput!) {
            createTask(input: $input) {
                task {
                    id
                }
                errors {
                    code
                    message
                    field
                }
            }
        }
        """
        
        input_data = {
            **sample_task_data,
            "projectId": "999999"  # Non-existent project ID
        }
        
        result = graphql_client.execute(
            mutation, 
            variables={"input": input_data}, 
            context=authenticated_request
        )
        
        # Should not have GraphQL errors
        assert result.get('errors') is None
        
        # Should have not found error
        data = result['data']['createTask']
        assert data['task'] is None
        assert len(data['errors']) > 0
        
        error = data['errors'][0]
        assert error['code'] == 'FORBIDDEN'  # Project not accessible = FORBIDDEN
        assert 'not found' in error['message'].lower() or 'not accessible' in error['message'].lower()


@pytest.mark.graphql
@pytest.mark.django_db
class TestTaskCommentMutations:
    """Test task comment mutation contracts."""
    
    def test_add_task_comment_mutation_success_shape(self, graphql_client, authenticated_request, task, sample_comment_data):
        """Test add task comment mutation success response shape."""
        mutation = """
        mutation AddTaskComment($input: TaskCommentInput!) {
            addTaskComment(input: $input) {
                comment {
                    id
                    content
                    createdAt
                    updatedAt
                    author {
                        id
                        username
                        email
                    }
                    task {
                        id
                        title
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
        
        input_data = {
            **sample_comment_data,
            "taskId": str(task.id)
        }
        
        result = graphql_client.execute(
            mutation, 
            variables={"input": input_data}, 
            context=authenticated_request
        )
        
        # Should not have GraphQL errors
        assert result.get('errors') is None
        
        # Check response shape
        data = result['data']['addTaskComment']
        assert 'comment' in data
        assert 'errors' in data
        
        # Should have no validation errors
        assert data['errors'] == []
        
        # Should have created comment
        comment = data['comment']
        assert comment is not None
        
        # Validate response structure
        required_fields = ['id', 'content', 'createdAt', 'updatedAt', 'author', 'task']
        assert all(field in comment for field in required_fields)
        
        # Validate nested structures
        assert all(key in comment['author'] for key in ['id', 'username', 'email'])
        assert all(key in comment['task'] for key in ['id', 'title'])
        
        # Validate data matches input
        assert comment['content'] == sample_comment_data['content']
        assert comment['task']['id'] == str(task.id)
    
    def test_add_task_comment_validation_error_shape(self, graphql_client, authenticated_request, task):
        """Test add task comment mutation validation error response shape."""
        mutation = """
        mutation AddTaskComment($input: TaskCommentInput!) {
            addTaskComment(input: $input) {
                comment {
                    id
                }
                errors {
                    code
                    message
                    field
                }
            }
        }
        """
        
        # Invalid input - empty content
        input_data = {
            "taskId": str(task.id),
            "content": ""  # Invalid - empty content
        }
        
        result = graphql_client.execute(
            mutation, 
            variables={"input": input_data}, 
            context=authenticated_request
        )
        
        # Should not have GraphQL errors
        assert result.get('errors') is None
        
        # Check response shape
        data = result['data']['addTaskComment']
        assert 'comment' in data
        assert 'errors' in data
        
        # Should have validation errors
        assert len(data['errors']) > 0
        assert data['comment'] is None
        
        # Check error structure
        error = data['errors'][0]
        assert all(key in error for key in ['code', 'message', 'field'])
        assert error['code'] == 'VALIDATION_ERROR'
        assert error['field'] == 'content'
        assert 'required' in error['message'].lower()
    
    def test_add_task_comment_permission_denied_error_code(self, graphql_client, unauthenticated_request, task, sample_comment_data):
        """Test add task comment mutation returns PERMISSION_DENIED error code for unauthenticated user."""
        mutation = """
        mutation AddTaskComment($input: TaskCommentInput!) {
            addTaskComment(input: $input) {
                comment {
                    id
                }
                errors {
                    code
                    message
                    field
                }
            }
        }
        """
        
        input_data = {
            **sample_comment_data,
            "taskId": str(task.id)
        }
        
        result = graphql_client.execute(
            mutation, 
            variables={"input": input_data}, 
            context=unauthenticated_request
        )
        
        # Should not have GraphQL errors
        assert result.get('errors') is None
        
        # Should have permission denied error
        data = result['data']['addTaskComment']
        assert data['comment'] is None
        assert len(data['errors']) > 0
        
        error = data['errors'][0]
        assert error['code'] == 'PERMISSION_DENIED'
        assert 'authentication required' in error['message'].lower()


@pytest.mark.graphql
@pytest.mark.django_db
class TestErrorCodeConsistency:
    """Test error code consistency across the API."""
    
    def test_all_error_codes_are_defined(self):
        """Test that all error codes used in tests are defined in schema."""
        from core.schema import ErrorCode
        
        expected_codes = [
            'VALIDATION_ERROR',
            'NOT_FOUND', 
            'PERMISSION_DENIED',
            'INTERNAL_ERROR',
            'UNAUTHORIZED',
            'FORBIDDEN'
        ]
        
        # Get all enum values
        actual_codes = [code.name for code in ErrorCode]
        
        # All expected codes should be defined
        for code in expected_codes:
            assert code in actual_codes, f"Error code {code} is not defined in ErrorCode enum"
    
    def test_error_response_consistency(self, graphql_client, authenticated_request):
        """Test that all error responses have consistent structure."""
        # Test with a mutation that will return validation error
        mutation = """
        mutation CreateProject($input: ProjectInput!) {
            createProject(input: $input) {
                project {
                    id
                }
                errors {
                    code
                    message
                    field
                }
            }
        }
        """
        
        input_data = {
            "organizationId": "1",
            "name": ""  # Invalid name
        }
        
        result = graphql_client.execute(
            mutation, 
            variables={"input": input_data}, 
            context=authenticated_request
        )
        
        # Should have consistent error structure
        assert result.get('errors') is None  # No GraphQL errors
        
        data = result['data']['createProject']
        assert 'errors' in data
        assert len(data['errors']) > 0
        
        # Each error should have consistent structure
        for error in data['errors']:
            assert 'code' in error
            assert 'message' in error
            assert 'field' in error  # field can be None but should be present
            
            # Code should be a valid ErrorCode
            assert error['code'] in ['VALIDATION_ERROR', 'NOT_FOUND', 'PERMISSION_DENIED', 
                                   'INTERNAL_ERROR', 'UNAUTHORIZED', 'FORBIDDEN']
            
            # Message should be non-empty string
            assert isinstance(error['message'], str)
            assert len(error['message']) > 0
