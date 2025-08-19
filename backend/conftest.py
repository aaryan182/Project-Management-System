"""
Pytest configuration and fixtures for the project management application.
"""
import pytest
from django.contrib.auth.models import User
from django.test import RequestFactory
from graphene.test import Client
from core.models import Organization, Project, Task, TaskComment
from core.schema import schema
import factory
from factory.django import DjangoModelFactory
from django.utils import timezone
from datetime import datetime, timedelta


# Factory classes for test data generation
class UserFactory(DjangoModelFactory):
    class Meta:
        model = User
    
    username = factory.Sequence(lambda n: f"user{n}")
    email = factory.LazyAttribute(lambda obj: f"{obj.username}@example.com")
    first_name = factory.Faker("first_name")
    last_name = factory.Faker("last_name")
    is_active = True


class OrganizationFactory(DjangoModelFactory):
    class Meta:
        model = Organization
    
    name = factory.Faker("company")
    slug = factory.LazyAttribute(lambda obj: obj.name.lower().replace(" ", "-").replace(",", "").replace(".", ""))
    description = factory.Faker("text", max_nb_chars=200)
    is_active = True

    @factory.post_generation
    def ensure_unique_slug(obj, create, extracted, **kwargs):
        """Ensure slug uniqueness by appending counter if needed."""
        if create:
            base_slug = obj.slug
            counter = 1
            while Organization.objects.filter(slug=obj.slug).exclude(pk=obj.pk).exists():
                obj.slug = f"{base_slug}-{counter}"
                counter += 1
            obj.save()


class ProjectFactory(DjangoModelFactory):
    class Meta:
        model = Project
    
    organization = factory.SubFactory(OrganizationFactory)
    name = factory.Faker("catch_phrase")
    description = factory.Faker("text", max_nb_chars=500)
    status = Project.Status.ACTIVE
    created_by = factory.SubFactory(UserFactory)
    start_date = factory.LazyFunction(lambda: timezone.now().date())
    end_date = factory.LazyFunction(lambda: timezone.now().date() + timedelta(days=30))

    @factory.post_generation
    def ensure_unique_name_per_org(obj, create, extracted, **kwargs):
        """Ensure project name is unique within organization."""
        if create:
            base_name = obj.name
            counter = 1
            while Project.objects.filter(
                organization=obj.organization, 
                name=obj.name
            ).exclude(pk=obj.pk).exists():
                obj.name = f"{base_name} {counter}"
                counter += 1
            obj.save()


class TaskFactory(DjangoModelFactory):
    class Meta:
        model = Task
    
    project = factory.SubFactory(ProjectFactory)
    title = factory.Faker("sentence", nb_words=4)
    description = factory.Faker("text", max_nb_chars=500)
    status = Task.Status.TODO
    priority = 3  # Low priority
    created_by = factory.SubFactory(UserFactory)
    assigned_to = factory.SubFactory(UserFactory)
    due_date = factory.LazyFunction(lambda: timezone.now() + timedelta(days=7))


class TaskCommentFactory(DjangoModelFactory):
    class Meta:
        model = TaskComment
    
    task = factory.SubFactory(TaskFactory)
    author = factory.SubFactory(UserFactory)
    content = factory.Faker("paragraph", nb_sentences=3)


# Specialized factories for specific test scenarios
class CompletedTaskFactory(TaskFactory):
    """Factory for completed tasks."""
    status = Task.Status.DONE
    completed_at = factory.LazyFunction(timezone.now)


class InProgressTaskFactory(TaskFactory):
    """Factory for in-progress tasks."""
    status = Task.Status.IN_PROGRESS


class HighPriorityTaskFactory(TaskFactory):
    """Factory for high priority tasks."""
    priority = 1


class OverdueTaskFactory(TaskFactory):
    """Factory for overdue tasks."""
    due_date = factory.LazyFunction(lambda: timezone.now() - timedelta(days=1))
    status = Task.Status.TODO


# Pytest fixtures
@pytest.fixture
def user():
    """Create a test user."""
    return UserFactory()


@pytest.fixture
def organization():
    """Create a test organization."""
    return OrganizationFactory()


@pytest.fixture
def project(organization):
    """Create a test project."""
    return ProjectFactory(organization=organization)


@pytest.fixture
def task(project):
    """Create a test task."""
    return TaskFactory(project=project)


@pytest.fixture
def task_comment(task):
    """Create a test task comment."""
    return TaskCommentFactory(task=task)


@pytest.fixture
def graphql_client():
    """Create a GraphQL test client."""
    return Client(schema)


@pytest.fixture
def request_factory():
    """Create a Django request factory."""
    return RequestFactory()


@pytest.fixture
def authenticated_request(request_factory, user, organization):
    """Create an authenticated request with organization context."""
    request = request_factory.post('/graphql/')
    request.user = user
    request.organization = organization
    return request


@pytest.fixture
def unauthenticated_request(request_factory, organization):
    """Create an unauthenticated request with organization context."""
    request = request_factory.post('/graphql/')
    request.user = None
    request.organization = organization
    return request


@pytest.fixture
def request_without_org(request_factory, user):
    """Create a request without organization context."""
    request = request_factory.post('/graphql/')
    request.user = user
    # No organization set
    return request


# Test data fixtures
@pytest.fixture
def sample_project_data():
    """Sample project data for mutations."""
    return {
        "name": "Test Project",
        "description": "A test project for E2E testing",
        "status": "ACTIVE",
        "start_date": "2024-01-01",
        "end_date": "2024-12-31"
    }


@pytest.fixture
def sample_task_data():
    """Sample task data for mutations."""
    return {
        "title": "Test Task",
        "description": "A test task for E2E testing",
        "status": "TODO",
        "priority": 1,  # High priority
        "due_date": "2024-12-31T23:59:59Z"
    }


@pytest.fixture
def sample_comment_data():
    """Sample comment data for mutations."""
    return {
        "content": "This is a test comment for E2E testing."
    }
