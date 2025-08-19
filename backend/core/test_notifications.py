"""
Tests for the notification system.
"""
from django.test import TestCase, override_settings
from django.contrib.auth.models import User
from django.utils import timezone
from unittest.mock import Mock, patch, call
from datetime import datetime, timedelta

from core.models import Organization, Project, Task
from core.notifications.base import (
    NotificationService, 
    NotificationPayload, 
    NotificationEventType,
    notification_service
)
from core.notifications.providers import MockNotificationProvider
from core.notifications.signals import task_signal_handler


class NotificationServiceTest(TestCase):
    """Test the NotificationService abstraction."""
    
    def setUp(self):
        """Set up test data."""
        self.service = NotificationService()
        self.mock_provider = Mock()
        self.mock_provider.is_enabled.return_value = True
        self.mock_provider.send_notification.return_value = True
        self.mock_provider.__class__.__name__ = 'MockProvider'
    
    def test_register_provider(self):
        """Test registering a notification provider."""
        self.service.register_provider(self.mock_provider)
        self.assertIn(self.mock_provider, self.service.get_providers())
    
    def test_unregister_provider(self):
        """Test unregistering a notification provider."""
        self.service.register_provider(self.mock_provider)
        self.service.unregister_provider(self.mock_provider)
        self.assertNotIn(self.mock_provider, self.service.get_providers())
    
    def test_send_notification_to_enabled_provider(self):
        """Test sending notification to enabled provider."""
        self.service.register_provider(self.mock_provider)
        payload = NotificationPayload(
            event_type=NotificationEventType.TASK_ASSIGNED,
            task_id=1,
            task_title="Test Task",
            project_name="Test Project",
            organization_name="Test Org"
        )
        
        results = self.service.send_notification(payload)
        
        self.mock_provider.send_notification.assert_called_once_with(payload)
        self.assertTrue(results['MockProvider'])
    
    def test_skip_disabled_provider(self):
        """Test that disabled providers are skipped."""
        self.mock_provider.is_enabled.return_value = False
        self.service.register_provider(self.mock_provider)
        
        payload = NotificationPayload(
            event_type=NotificationEventType.TASK_ASSIGNED,
            task_id=1,
            task_title="Test Task",
            project_name="Test Project",
            organization_name="Test Org"
        )
        
        results = self.service.send_notification(payload)
        
        self.mock_provider.send_notification.assert_not_called()
        self.assertFalse(results['MockProvider'])


@override_settings(
    ENABLE_NOTIFICATIONS=True,
    ENABLE_MOCK_NOTIFICATIONS=True
)
class TaskNotificationSignalTest(TestCase):
    """Test that notifications are triggered exactly once per task event."""
    
    def setUp(self):
        """Set up test data."""
        # Create test data
        self.organization = Organization.objects.create(
            name="Test Organization",
            slug="test-org"
        )
        self.project = Project.objects.create(
            name="Test Project",
            organization=self.organization
        )
        self.user1 = User.objects.create_user(
            username="user1",
            email="user1@example.com"
        )
        self.user2 = User.objects.create_user(
            username="user2", 
            email="user2@example.com"
        )
        
        # Clear any existing state
        task_signal_handler._previous_states.clear()
    
    def tearDown(self):
        """Clean up after each test."""
        task_signal_handler._previous_states.clear()

    @patch.object(notification_service, 'send_notification')
    def test_task_assignment_notification_called_once(self, mock_send):
        """Test that assignment notification is called exactly once."""
        # Create task without assignment
        task = Task.objects.create(
            title="Test Task",
            project=self.project,
            created_by=self.user1
        )
        
        # Assign the task
        task.assigned_to = self.user2
        task.save()
        
        # Verify notification was called exactly once
        self.assertEqual(mock_send.call_count, 1)
        
        # Verify the payload
        call_args = mock_send.call_args[0][0]  # First positional argument
        self.assertEqual(call_args.event_type, NotificationEventType.TASK_ASSIGNED)
        self.assertEqual(call_args.task_id, task.id)
        self.assertEqual(call_args.assigned_user, self.user2)

    @patch.object(notification_service, 'send_notification')
    def test_task_completion_notification_called_once(self, mock_send):
        """Test that completion notification is called exactly once."""
        # Create assigned task
        task = Task.objects.create(
            title="Test Task",
            project=self.project,
            assigned_to=self.user2,
            created_by=self.user1,
            status=Task.Status.TODO
        )
        
        # Reset mock to ignore the assignment notification from creation
        mock_send.reset_mock()
        
        # Mark task as done
        task.status = Task.Status.DONE
        task.save()
        
        # Verify notification was called exactly once (for completion only)
        self.assertEqual(mock_send.call_count, 1)
        
        # Verify the payload
        call_args = mock_send.call_args[0][0]  # First positional argument
        self.assertEqual(call_args.event_type, NotificationEventType.TASK_COMPLETED)
        self.assertEqual(call_args.task_id, task.id)
        self.assertEqual(call_args.completed_by_user, self.user2)

    @patch.object(notification_service, 'send_notification')
    def test_multiple_saves_without_relevant_changes_no_notifications(self, mock_send):
        """Test that irrelevant changes don't trigger notifications."""
        # Create and assign task
        task = Task.objects.create(
            title="Test Task",
            project=self.project,
            assigned_to=self.user2,
            created_by=self.user1
        )
        
        # Reset mock to ignore the assignment notification
        mock_send.reset_mock()
        
        # Make irrelevant changes
        task.description = "Updated description"
        task.save()
        
        task.priority = 1  # Change priority
        task.save()
        
        task.due_date = timezone.now() + timedelta(days=1)
        task.save()
        
        # Verify no notifications were sent
        self.assertEqual(mock_send.call_count, 0)

    @patch.object(notification_service, 'send_notification')
    def test_reassignment_triggers_new_notification(self, mock_send):
        """Test that reassigning a task triggers a new notification."""
        # Create and assign task
        task = Task.objects.create(
            title="Test Task",
            project=self.project,
            assigned_to=self.user1,
            created_by=self.user1
        )
        
        # Reset mock to ignore the first assignment
        mock_send.reset_mock()
        
        # Reassign to different user
        task.assigned_to = self.user2
        task.save()
        
        # Verify notification was called for reassignment
        self.assertEqual(mock_send.call_count, 1)
        
        call_args = mock_send.call_args[0][0]
        self.assertEqual(call_args.event_type, NotificationEventType.TASK_ASSIGNED)
        self.assertEqual(call_args.assigned_user, self.user2)

    @patch.object(notification_service, 'send_notification')
    def test_completion_status_change_back_and_forth(self, mock_send):
        """Test that changing completion status back and forth works correctly."""
        # Create assigned task
        task = Task.objects.create(
            title="Test Task",
            project=self.project,
            assigned_to=self.user2,
            created_by=self.user1,
            status=Task.Status.TODO
        )
        
        # Reset mock to ignore assignment
        mock_send.reset_mock()
        
        # Mark as done
        task.status = Task.Status.DONE
        task.save()
        
        # Verify completion notification
        self.assertEqual(mock_send.call_count, 1)
        self.assertEqual(
            mock_send.call_args[0][0].event_type, 
            NotificationEventType.TASK_COMPLETED
        )
        
        # Reset mock
        mock_send.reset_mock()
        
        # Change back to in progress
        task.status = Task.Status.IN_PROGRESS
        task.save()
        
        # No notification should be sent for this change
        self.assertEqual(mock_send.call_count, 0)
        
        # Mark as done again
        task.status = Task.Status.DONE
        task.save()
        
        # Should trigger completion notification again
        self.assertEqual(mock_send.call_count, 1)
        self.assertEqual(
            mock_send.call_args[0][0].event_type, 
            NotificationEventType.TASK_COMPLETED
        )

    @patch.object(notification_service, 'send_notification')
    def test_both_assignment_and_completion_in_single_save(self, mock_send):
        """Test when assignment and completion happen in the same save."""
        # Create unassigned, incomplete task
        task = Task.objects.create(
            title="Test Task",
            project=self.project,
            created_by=self.user1,
            status=Task.Status.TODO
        )
        
        # Assign and complete in single operation
        task.assigned_to = self.user2
        task.status = Task.Status.DONE
        task.save()
        
        # Should trigger both notifications
        self.assertEqual(mock_send.call_count, 2)
        
        # Check both notification types were called
        call_types = [call[0][0].event_type for call in mock_send.call_args_list]
        self.assertIn(NotificationEventType.TASK_ASSIGNED, call_types)
        self.assertIn(NotificationEventType.TASK_COMPLETED, call_types)


@override_settings(
    ENABLE_NOTIFICATIONS=True,
    ENABLE_MOCK_NOTIFICATIONS=True
)
class MockNotificationProviderTest(TestCase):
    """Test the MockNotificationProvider."""
    
    def setUp(self):
        """Set up test data."""
        self.provider = MockNotificationProvider()
        self.user = User.objects.create_user(
            username="testuser",
            email="test@example.com"
        )
    
    def test_is_enabled_when_settings_enabled(self):
        """Test provider is enabled when settings are enabled."""
        self.assertTrue(self.provider.is_enabled())
    
    @override_settings(ENABLE_NOTIFICATIONS=False)
    def test_is_disabled_when_notifications_disabled(self):
        """Test provider is disabled when notifications are disabled."""
        self.assertFalse(self.provider.is_enabled())
    
    @override_settings(ENABLE_MOCK_NOTIFICATIONS=False)
    def test_is_disabled_when_mock_disabled(self):
        """Test provider is disabled when mock notifications are disabled."""
        self.assertFalse(self.provider.is_enabled())
    
    def test_send_notification_success(self):
        """Test successful notification sending."""
        payload = NotificationPayload(
            event_type=NotificationEventType.TASK_ASSIGNED,
            task_id=1,
            task_title="Test Task",
            project_name="Test Project",
            organization_name="Test Org",
            assigned_user=self.user
        )
        
        result = self.provider.send_notification(payload)
        self.assertTrue(result)
    
    def test_payload_to_dict_conversion(self):
        """Test that payload converts to dict correctly."""
        payload = NotificationPayload(
            event_type=NotificationEventType.TASK_COMPLETED,
            task_id=123,
            task_title="Complete Task",
            project_name="Important Project",
            organization_name="Big Corp",
            completed_by_user=self.user,
            metadata={"priority": "high"}
        )
        
        result_dict = payload.to_dict()
        
        self.assertEqual(result_dict['event_type'], 'task_completed')
        self.assertEqual(result_dict['task_id'], 123)
        self.assertEqual(result_dict['completed_by_user']['username'], 'testuser')
        self.assertEqual(result_dict['metadata']['priority'], 'high')


@override_settings(
    ENABLE_NOTIFICATIONS=False
)
class DisabledNotificationTest(TestCase):
    """Test behavior when notifications are disabled."""
    
    def setUp(self):
        """Set up test data."""
        self.organization = Organization.objects.create(
            name="Test Organization",
            slug="test-org"
        )
        self.project = Project.objects.create(
            name="Test Project",
            organization=self.organization
        )
        self.user = User.objects.create_user(
            username="testuser",
            email="test@example.com"
        )
    
    @patch.object(notification_service, 'send_notification')
    def test_no_notifications_when_disabled(self, mock_send):
        """Test that no notifications are sent when disabled."""
        # Create and assign task
        task = Task.objects.create(
            title="Test Task",
            project=self.project,
            assigned_to=self.user,
            created_by=self.user
        )
        
        # Mark as done
        task.status = Task.Status.DONE
        task.save()
        
        # Verify send_notification was still called (by signals)
        # but providers should not actually send due to settings
        self.assertTrue(mock_send.called)
        
        # Test that mock provider would be disabled
        provider = MockNotificationProvider()
        self.assertFalse(provider.is_enabled())
