"""
GraphQL schema for the project management API
"""
import graphene
from graphene import relay
from graphene_django import DjangoObjectType
from graphene_django.debug import DjangoDebug
from graphene_django.filter import DjangoFilterConnectionField
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import validate_email
from django.utils import timezone
from django.db import transaction, models as db_models
from django.db.models import Count, Q, Case, When, F, FloatField
import re

from .models import Organization, Project, Task, TaskComment
from .middleware import get_org_context, assert_in_org


# Custom error types
class ErrorCode(graphene.Enum):
    VALIDATION_ERROR = "VALIDATION_ERROR"
    NOT_FOUND = "NOT_FOUND"
    PERMISSION_DENIED = "PERMISSION_DENIED"
    INTERNAL_ERROR = "INTERNAL_ERROR"
    UNAUTHORIZED = "UNAUTHORIZED"
    FORBIDDEN = "FORBIDDEN"


class GraphQLValidationError(graphene.ObjectType):
    """Custom validation error type"""
    code = graphene.Field(ErrorCode, required=True)
    message = graphene.String(required=True)
    field = graphene.String()


# GraphQL Types
class UserType(DjangoObjectType):
    """GraphQL type for User model"""
    class Meta:
        model = User
        fields = ("id", "username", "email", "first_name", "last_name", "date_joined")


class OrganizationType(DjangoObjectType):
    """GraphQL type for Organization model"""
    class Meta:
        model = Organization
        fields = ("id", "name", "slug", "description", "created_at", "updated_at", "is_active")
        interfaces = (relay.Node,)


class ProjectStatusEnum(graphene.Enum):
    """Project status enum for GraphQL"""
    ACTIVE = Project.Status.ACTIVE
    COMPLETED = Project.Status.COMPLETED
    ON_HOLD = Project.Status.ON_HOLD


class ProjectStatistics(graphene.ObjectType):
    """Project statistics type for GraphQL"""
    task_count = graphene.Int(description="Total number of tasks in the project")
    completed_tasks = graphene.Int(description="Number of completed tasks in the project")
    completion_rate = graphene.Float(description="Completion rate as a percentage (0-100)")


class ProjectType(DjangoObjectType):
    """GraphQL type for Project model"""
    status = graphene.Field(ProjectStatusEnum)
    statistics = graphene.Field(ProjectStatistics, description="Project task statistics")
    
    class Meta:
        model = Project
        fields = ("id", "organization", "name", "description", "status", 
                 "start_date", "end_date", "created_by", "created_at", "updated_at")
        interfaces = (relay.Node,)
    
    def resolve_statistics(self, info):
        """Resolve project statistics with organization scoping and N+1 prevention"""
        try:
            org_ctx = get_org_context(info)
            
            # Check if this project belongs to the organization context
            project_queryset = Project.objects.filter(id=self.id)
            scoped_projects = assert_in_org(project_queryset, org_ctx)
            if not scoped_projects.exists():
                # Return empty statistics if project doesn't belong to organization
                return ProjectStatistics(
                    task_count=0,
                    completed_tasks=0,
                    completion_rate=0.0
                )
            
            # Use efficient aggregation with organization scoping
            # Get tasks that belong to this project and are within the organization
            task_queryset = Task.objects.filter(project=self)
            scoped_tasks = assert_in_org(task_queryset, org_ctx)
            
            # Aggregate task statistics using annotations
            stats = scoped_tasks.aggregate(
                task_count=Count('id'),
                completed_tasks=Count(
                    'id',
                    filter=Q(status=Task.Status.DONE)
                )
            )
            
            # Calculate completion rate
            task_count = stats['task_count'] or 0
            completed_tasks = stats['completed_tasks'] or 0
            completion_rate = (completed_tasks / task_count * 100) if task_count > 0 else 0.0
            
            return ProjectStatistics(
                task_count=task_count,
                completed_tasks=completed_tasks,
                completion_rate=round(completion_rate, 2)
            )
            
        except AttributeError:
            # Return empty statistics if organization context is missing
            return ProjectStatistics(
                task_count=0,
                completed_tasks=0,
                completion_rate=0.0
            )


class TaskStatusEnum(graphene.Enum):
    """Task status enum for GraphQL"""
    TODO = Task.Status.TODO
    IN_PROGRESS = Task.Status.IN_PROGRESS
    DONE = Task.Status.DONE


class TaskPriorityEnum(graphene.Enum):
    """Task priority enum for GraphQL"""
    HIGH = 1
    MEDIUM = 2
    LOW = 3


class TaskType(DjangoObjectType):
    """GraphQL type for Task model"""
    status = graphene.Field(TaskStatusEnum)
    priority = graphene.Field(TaskPriorityEnum)
    
    class Meta:
        model = Task
        fields = ("id", "project", "title", "description", "status", "priority",
                 "assigned_to", "created_by", "due_date", "completed_at", 
                 "created_at", "updated_at")
        interfaces = (relay.Node,)


class TaskCommentType(DjangoObjectType):
    """GraphQL type for TaskComment model"""
    class Meta:
        model = TaskComment
        fields = ("id", "task", "author", "content", "created_at", "updated_at")
        interfaces = (relay.Node,)


# Connection types for pagination
class ProjectConnection(relay.Connection):
    """Connection for Project pagination"""
    class Meta:
        node = ProjectType


class TaskConnection(relay.Connection):
    """Connection for Task pagination"""
    class Meta:
        node = TaskType


# Input types for mutations
class ProjectInput(graphene.InputObjectType):
    """Input type for project creation/update"""
    organization_id = graphene.ID(required=True)
    name = graphene.String(required=True)
    description = graphene.String()
    status = graphene.Field(ProjectStatusEnum)
    start_date = graphene.Date()
    end_date = graphene.Date()


class TaskInput(graphene.InputObjectType):
    """Input type for task creation/update"""
    project_id = graphene.ID(required=True)
    title = graphene.String(required=True)
    description = graphene.String()
    status = graphene.Field(TaskStatusEnum)
    priority = graphene.Field(TaskPriorityEnum)
    assigned_to_id = graphene.ID()
    due_date = graphene.DateTime()


class TaskCommentInput(graphene.InputObjectType):
    """Input type for task comment creation"""
    task_id = graphene.ID(required=True)
    content = graphene.String(required=True)


# Validation helpers
def validate_required_field(value, field_name):
    """Validate required field"""
    if not value or (isinstance(value, str) and not value.strip()):
        raise DjangoValidationError(f"{field_name} is required")


def validate_min_length(value, field_name, min_length=2):
    """Validate minimum length"""
    if value and len(value.strip()) < min_length:
        raise DjangoValidationError(f"{field_name} must be at least {min_length} characters long")


def validate_email_format(email):
    """Validate email format"""
    if email:
        try:
            validate_email(email)
        except DjangoValidationError:
            raise DjangoValidationError("Invalid email format")


# Mutations
class CreateProject(graphene.Mutation):
    """Mutation to create a new project"""
    class Arguments:
        input = ProjectInput(required=True)
    
    project = graphene.Field(ProjectType)
    errors = graphene.List(GraphQLValidationError)
    
    @staticmethod
    def mutate(root, info, input):
        errors = []
        
        try:
            # Get organization context and validate access
            try:
                org_ctx = get_org_context(info)
            except AttributeError:
                errors.append(GraphQLValidationError(
                    code=ErrorCode.UNAUTHORIZED,
                    message="Organization context required"
                ))
                return CreateProject(project=None, errors=errors)
            
            # Validation
            try:
                validate_required_field(input.name, "name")
                validate_min_length(input.name, "name")
            except DjangoValidationError as e:
                errors.append(GraphQLValidationError(
                    code=ErrorCode.VALIDATION_ERROR,
                    message=str(e),
                    field="name"
                ))
                return CreateProject(project=None, errors=errors)
            
            # Validate that the organization_id matches the context organization
            if str(org_ctx.id) != str(input.organization_id):
                errors.append(GraphQLValidationError(
                    code=ErrorCode.FORBIDDEN,
                    message="Cannot create project for different organization",
                    field="organization_id"
                ))
                return CreateProject(project=None, errors=errors)
            
            # Check if project name is unique within organization
            if Project.objects.filter(organization=org_ctx, name=input.name).exists():
                errors.append(GraphQLValidationError(
                    code=ErrorCode.VALIDATION_ERROR,
                    message="Project name already exists in this organization",
                    field="name"
                ))
                return CreateProject(project=None, errors=errors)
            
            # Create project
            with transaction.atomic():
                project = Project.objects.create(
                    organization=org_ctx,
                    name=input.name.strip(),
                    description=input.description or "",
                    status=input.status or Project.Status.ACTIVE,
                    start_date=input.start_date,
                    end_date=input.end_date,
                    created_by=info.context.user if info.context.user.is_authenticated else None
                )
            
            return CreateProject(project=project, errors=[])
            
        except Exception as e:
            errors.append(GraphQLValidationError(
                code=ErrorCode.INTERNAL_ERROR,
                message=str(e)
            ))
            return CreateProject(project=None, errors=errors)


class UpdateProject(graphene.Mutation):
    """Mutation to update an existing project"""
    class Arguments:
        id = graphene.ID(required=True)
        input = ProjectInput(required=True)
    
    project = graphene.Field(ProjectType)
    errors = graphene.List(GraphQLValidationError)
    
    @staticmethod
    def mutate(root, info, id, input):
        errors = []
        
        try:
            # Get organization context and validate access
            try:
                org_ctx = get_org_context(info)
            except AttributeError:
                errors.append(GraphQLValidationError(
                    code=ErrorCode.UNAUTHORIZED,
                    message="Organization context required"
                ))
                return UpdateProject(project=None, errors=errors)
            
            # Get project with organization scoping
            try:
                project_queryset = Project.objects.filter(id=id)
                scoped_projects = assert_in_org(project_queryset, org_ctx)
                project = scoped_projects.first()
                if not project:
                    raise Project.DoesNotExist
            except Project.DoesNotExist:
                errors.append(GraphQLValidationError(
                    code=ErrorCode.NOT_FOUND,
                    message="Project not found"
                ))
                return UpdateProject(project=None, errors=errors)
            
            # Validation
            try:
                validate_required_field(input.name, "name")
                validate_min_length(input.name, "name")
            except DjangoValidationError as e:
                errors.append(GraphQLValidationError(
                    code=ErrorCode.VALIDATION_ERROR,
                    message=str(e),
                    field="name"
                ))
                return UpdateProject(project=None, errors=errors)
            
            # Validate that the organization_id matches the context organization
            if str(org_ctx.id) != str(input.organization_id):
                errors.append(GraphQLValidationError(
                    code=ErrorCode.FORBIDDEN,
                    message="Cannot move project to different organization",
                    field="organization_id"
                ))
                return UpdateProject(project=None, errors=errors)
            
            # Check if project name is unique within organization (excluding current project)
            if Project.objects.filter(
                organization=org_ctx, 
                name=input.name
            ).exclude(id=id).exists():
                errors.append(GraphQLValidationError(
                    code=ErrorCode.VALIDATION_ERROR,
                    message="Project name already exists in this organization",
                    field="name"
                ))
                return UpdateProject(project=None, errors=errors)
            
            # Update project
            with transaction.atomic():
                project.name = input.name.strip()
                project.description = input.description or ""
                if input.status:
                    project.status = input.status
                project.start_date = input.start_date
                project.end_date = input.end_date
                project.save()
            
            return UpdateProject(project=project, errors=[])
            
        except Exception as e:
            errors.append(GraphQLValidationError(
                code=ErrorCode.INTERNAL_ERROR,
                message=str(e)
            ))
            return UpdateProject(project=None, errors=errors)


class CreateTask(graphene.Mutation):
    """Mutation to create a new task"""
    class Arguments:
        input = TaskInput(required=True)
    
    task = graphene.Field(TaskType)
    errors = graphene.List(GraphQLValidationError)
    
    @staticmethod
    def mutate(root, info, input):
        errors = []
        
        try:
            # Get organization context and validate access
            try:
                org_ctx = get_org_context(info)
            except AttributeError:
                errors.append(GraphQLValidationError(
                    code=ErrorCode.UNAUTHORIZED,
                    message="Organization context required"
                ))
                return CreateTask(task=None, errors=errors)
            
            # Validation
            try:
                validate_required_field(input.title, "title")
                validate_min_length(input.title, "title")
            except DjangoValidationError as e:
                errors.append(GraphQLValidationError(
                    code=ErrorCode.VALIDATION_ERROR,
                    message=str(e),
                    field="title"
                ))
                return CreateTask(task=None, errors=errors)
            
            # Check if project exists and belongs to organization
            try:
                project_queryset = Project.objects.filter(id=input.project_id)
                scoped_projects = assert_in_org(project_queryset, org_ctx)
                project = scoped_projects.first()
                if not project:
                    raise Project.DoesNotExist
            except Project.DoesNotExist:
                errors.append(GraphQLValidationError(
                    code=ErrorCode.FORBIDDEN,
                    message="Project not found or not accessible",
                    field="project_id"
                ))
                return CreateTask(task=None, errors=errors)
            
            # Check if assigned user exists
            assigned_to = None
            if input.assigned_to_id:
                try:
                    assigned_to = User.objects.get(id=input.assigned_to_id)
                except User.DoesNotExist:
                    errors.append(GraphQLValidationError(
                        code=ErrorCode.NOT_FOUND,
                        message="Assigned user not found",
                        field="assigned_to_id"
                    ))
                    return CreateTask(task=None, errors=errors)
            
            # Create task
            with transaction.atomic():
                task = Task.objects.create(
                    project=project,
                    title=input.title.strip(),
                    description=input.description or "",
                    status=input.status or Task.Status.TODO,
                    priority=input.priority or 3,  # Default to Low
                    assigned_to=assigned_to,
                    created_by=info.context.user if info.context.user.is_authenticated else None,
                    due_date=input.due_date
                )
            
            return CreateTask(task=task, errors=[])
            
        except Exception as e:
            errors.append(GraphQLValidationError(
                code=ErrorCode.INTERNAL_ERROR,
                message=str(e)
            ))
            return CreateTask(task=None, errors=errors)


class UpdateTask(graphene.Mutation):
    """Mutation to update an existing task"""
    class Arguments:
        id = graphene.ID(required=True)
        input = TaskInput(required=True)
    
    task = graphene.Field(TaskType)
    errors = graphene.List(GraphQLValidationError)
    
    @staticmethod
    def mutate(root, info, id, input):
        errors = []
        
        try:
            # Get organization context and validate access
            try:
                org_ctx = get_org_context(info)
            except AttributeError:
                errors.append(GraphQLValidationError(
                    code=ErrorCode.UNAUTHORIZED,
                    message="Organization context required"
                ))
                return UpdateTask(task=None, errors=errors)
            
            # Get task with organization scoping
            try:
                task_queryset = Task.objects.filter(id=id)
                scoped_tasks = assert_in_org(task_queryset, org_ctx)
                task = scoped_tasks.first()
                if not task:
                    raise Task.DoesNotExist
            except Task.DoesNotExist:
                errors.append(GraphQLValidationError(
                    code=ErrorCode.NOT_FOUND,
                    message="Task not found"
                ))
                return UpdateTask(task=None, errors=errors)
            
            # Validation
            try:
                validate_required_field(input.title, "title")
                validate_min_length(input.title, "title")
            except DjangoValidationError as e:
                errors.append(GraphQLValidationError(
                    code=ErrorCode.VALIDATION_ERROR,
                    message=str(e),
                    field="title"
                ))
                return UpdateTask(task=None, errors=errors)
            
            # Check if project exists and belongs to organization
            try:
                project_queryset = Project.objects.filter(id=input.project_id)
                scoped_projects = assert_in_org(project_queryset, org_ctx)
                project = scoped_projects.first()
                if not project:
                    raise Project.DoesNotExist
            except Project.DoesNotExist:
                errors.append(GraphQLValidationError(
                    code=ErrorCode.FORBIDDEN,
                    message="Project not found or not accessible",
                    field="project_id"
                ))
                return UpdateTask(task=None, errors=errors)
            
            # Check if assigned user exists
            assigned_to = None
            if input.assigned_to_id:
                try:
                    assigned_to = User.objects.get(id=input.assigned_to_id)
                except User.DoesNotExist:
                    errors.append(GraphQLValidationError(
                        code=ErrorCode.NOT_FOUND,
                        message="Assigned user not found",
                        field="assigned_to_id"
                    ))
                    return UpdateTask(task=None, errors=errors)
            
            # Update task
            with transaction.atomic():
                task.project = project
                task.title = input.title.strip()
                task.description = input.description or ""
                if input.status:
                    task.status = input.status
                if input.priority:
                    task.priority = input.priority
                task.assigned_to = assigned_to
                task.due_date = input.due_date
                task.save()  # This will trigger the auto-completion logic in the model
            
            return UpdateTask(task=task, errors=[])
            
        except Exception as e:
            errors.append(GraphQLValidationError(
                code=ErrorCode.INTERNAL_ERROR,
                message=str(e)
            ))
            return UpdateTask(task=None, errors=errors)


class AddTaskComment(graphene.Mutation):
    """Mutation to add a comment to a task"""
    class Arguments:
        input = TaskCommentInput(required=True)
    
    comment = graphene.Field(TaskCommentType)
    errors = graphene.List(GraphQLValidationError)
    
    @staticmethod
    def mutate(root, info, input):
        errors = []
        
        try:
            # Get organization context and validate access
            try:
                org_ctx = get_org_context(info)
            except AttributeError:
                errors.append(GraphQLValidationError(
                    code=ErrorCode.UNAUTHORIZED,
                    message="Organization context required"
                ))
                return AddTaskComment(comment=None, errors=errors)
            
            # Validation
            try:
                validate_required_field(input.content, "content")
                validate_min_length(input.content, "content", min_length=1)
            except DjangoValidationError as e:
                errors.append(GraphQLValidationError(
                    code=ErrorCode.VALIDATION_ERROR,
                    message=str(e),
                    field="content"
                ))
                return AddTaskComment(comment=None, errors=errors)
            
            # Check if task exists and belongs to organization
            try:
                task_queryset = Task.objects.filter(id=input.task_id)
                scoped_tasks = assert_in_org(task_queryset, org_ctx)
                task = scoped_tasks.first()
                if not task:
                    raise Task.DoesNotExist
            except Task.DoesNotExist:
                errors.append(GraphQLValidationError(
                    code=ErrorCode.FORBIDDEN,
                    message="Task not found or not accessible",
                    field="task_id"
                ))
                return AddTaskComment(comment=None, errors=errors)
            
            # Check if user is authenticated
            if not info.context.user.is_authenticated:
                errors.append(GraphQLValidationError(
                    code=ErrorCode.PERMISSION_DENIED,
                    message="Authentication required to add comments"
                ))
                return AddTaskComment(comment=None, errors=errors)
            
            # Create comment
            with transaction.atomic():
                comment = TaskComment.objects.create(
                    task=task,
                    author=info.context.user,
                    content=input.content.strip()
                )
            
            return AddTaskComment(comment=comment, errors=[])
            
        except Exception as e:
            errors.append(GraphQLValidationError(
                code=ErrorCode.INTERNAL_ERROR,
                message=str(e)
            ))
            return AddTaskComment(comment=None, errors=errors)


class Query(graphene.ObjectType):
    """
    Root query for the GraphQL API
    """
    debug = graphene.Field(DjangoDebug, name='__debug')
    
    # Health check query
    health = graphene.String(description="Health check endpoint")
    
    # Single object queries
    project = graphene.Field(
        ProjectType,
        id=graphene.ID(required=True),
        description="Fetch a single project by ID"
    )
    
    task = graphene.Field(
        TaskType,
        id=graphene.ID(required=True),
        description="Fetch a single task by ID"
    )
    
    # List queries with filters and pagination
    projects = relay.ConnectionField(
        ProjectConnection,
        organization_id=graphene.ID(description="Filter by organization"),
        status=graphene.Field(ProjectStatusEnum, description="Filter by status"),
        created_by_id=graphene.ID(description="Filter by creator"),
        description="List projects with filtering and pagination"
    )
    
    tasks = relay.ConnectionField(
        TaskConnection,
        project_id=graphene.ID(description="Filter by project"),
        status=graphene.Field(TaskStatusEnum, description="Filter by status"),
        assigned_to_id=graphene.ID(description="Filter by assigned user"),
        priority=graphene.Field(TaskPriorityEnum, description="Filter by priority"),
        description="List tasks with filtering and pagination"
    )
    
    def resolve_health(self, info):
        """Resolve health check query"""
        return "healthy"
    
    def resolve_project(self, info, id):
        """Resolve single project query with organization scoping"""
        try:
            org_ctx = get_org_context(info)
            queryset = Project.objects.select_related('organization', 'created_by').prefetch_related('tasks').filter(id=id)
            scoped_queryset = assert_in_org(queryset, org_ctx)
            return scoped_queryset.first()
        except (Project.DoesNotExist, AttributeError):
            return None
    
    def resolve_task(self, info, id):
        """Resolve single task query with organization scoping"""
        try:
            org_ctx = get_org_context(info)
            queryset = Task.objects.filter(id=id)
            scoped_queryset = assert_in_org(queryset, org_ctx)
            return scoped_queryset.first()
        except (Task.DoesNotExist, AttributeError):
            return None
    
    def resolve_projects(self, info, **kwargs):
        """Resolve projects list query with filtering and organization scoping"""
        try:
            org_ctx = get_org_context(info)
            queryset = Project.objects.select_related('organization', 'created_by').prefetch_related('tasks').all()
            
            # Apply organization scoping first
            queryset = assert_in_org(queryset, org_ctx)
            
            # Apply additional filters (organization_id filter is redundant now)
            if 'status' in kwargs:
                queryset = queryset.filter(status=kwargs['status'])
            if 'created_by_id' in kwargs:
                queryset = queryset.filter(created_by_id=kwargs['created_by_id'])
            
            return queryset
        except AttributeError:
            # Return empty queryset if organization context is missing
            return Project.objects.none()
    
    def resolve_tasks(self, info, **kwargs):
        """Resolve tasks list query with filtering and organization scoping"""
        try:
            org_ctx = get_org_context(info)
            queryset = Task.objects.select_related(
                'project', 'project__organization', 'assigned_to', 'created_by'
            ).all()
            
            # Apply organization scoping first
            queryset = assert_in_org(queryset, org_ctx)
            
            # Apply additional filters
            if 'project_id' in kwargs:
                # Ensure the project belongs to the organization
                project_queryset = Project.objects.filter(id=kwargs['project_id'])
                scoped_projects = assert_in_org(project_queryset, org_ctx)
                if scoped_projects.exists():
                    queryset = queryset.filter(project_id=kwargs['project_id'])
                else:
                    return Task.objects.none()
            if 'status' in kwargs:
                queryset = queryset.filter(status=kwargs['status'])
            if 'assigned_to_id' in kwargs:
                queryset = queryset.filter(assigned_to_id=kwargs['assigned_to_id'])
            if 'priority' in kwargs:
                queryset = queryset.filter(priority=kwargs['priority'])
            
            return queryset
        except AttributeError:
            # Return empty queryset if organization context is missing
            return Task.objects.none()


class Mutation(graphene.ObjectType):
    """
    Root mutation for the GraphQL API
    """
    debug = graphene.Field(DjangoDebug, name='__debug')
    
    # Project mutations
    create_project = CreateProject.Field()
    update_project = UpdateProject.Field()
    
    # Task mutations
    create_task = CreateTask.Field()
    update_task = UpdateTask.Field()
    
    # Comment mutations
    add_task_comment = AddTaskComment.Field()


# Create the schema
schema = graphene.Schema(query=Query, mutation=Mutation)
