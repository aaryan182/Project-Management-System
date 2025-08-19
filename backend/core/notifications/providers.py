"""
Notification provider implementations.
"""
import logging
import json
from django.conf import settings
from .base import NotificationProvider, NotificationPayload


class MockNotificationProvider(NotificationProvider):
    """
    Mock notification provider that logs payloads to the console.
    Useful for development and testing.
    """
    
    def __init__(self, logger_name: str = 'notifications.mock'):
        self.logger = logging.getLogger(logger_name)
    
    def send_notification(self, payload: NotificationPayload) -> bool:
        """
        Log the notification payload to the console.
        
        Args:
            payload: The notification payload to log
            
        Returns:
            bool: Always returns True for mock provider
        """
        try:
            payload_dict = payload.to_dict()
            
            # Format the log message nicely
            self.logger.info(
                f"📧 NOTIFICATION SENT:\n"
                f"   Event Type: {payload_dict['event_type']}\n"
                f"   Task: {payload_dict['task_title']} (ID: {payload_dict['task_id']})\n"
                f"   Project: {payload_dict['project_name']}\n"
                f"   Organization: {payload_dict['organization_name']}\n"
                f"   Assigned User: {payload_dict['assigned_user']['username'] if payload_dict['assigned_user'] else 'None'}\n"
                f"   Completed By: {payload_dict['completed_by_user']['username'] if payload_dict['completed_by_user'] else 'None'}\n"
                f"   Full Payload: {json.dumps(payload_dict, indent=2)}"
            )
            
            return True
            
        except Exception as e:
            self.logger.error(f"Failed to log notification payload: {e}")
            return False
    
    def is_enabled(self) -> bool:
        """
        Check if mock notifications are enabled via environment variable.
        
        Returns:
            bool: True if ENABLE_NOTIFICATIONS is True and provider is enabled
        """
        notifications_enabled = getattr(settings, 'ENABLE_NOTIFICATIONS', False)
        mock_provider_enabled = getattr(settings, 'ENABLE_MOCK_NOTIFICATIONS', True)
        
        return notifications_enabled and mock_provider_enabled


class EmailNotificationProvider(NotificationProvider):
    """
    Email notification provider (placeholder for future implementation).
    """
    
    def send_notification(self, payload: NotificationPayload) -> bool:
        """
        Send email notification.
        
        Args:
            payload: The notification payload
            
        Returns:
            bool: True if email was sent successfully
        """
        # TODO: Implement actual email sending
        # This could use Django's email backend, SendGrid, etc.
        logger = logging.getLogger('notifications.email')
        logger.info(f"Email notification would be sent for: {payload.event_type.value}")
        return True
    
    def is_enabled(self) -> bool:
        """Check if email notifications are enabled."""
        notifications_enabled = getattr(settings, 'ENABLE_NOTIFICATIONS', False)
        email_provider_enabled = getattr(settings, 'ENABLE_EMAIL_NOTIFICATIONS', False)
        
        return notifications_enabled and email_provider_enabled


class SlackNotificationProvider(NotificationProvider):
    """
    Slack notification provider (placeholder for future implementation).
    """
    
    def send_notification(self, payload: NotificationPayload) -> bool:
        """
        Send Slack notification.
        
        Args:
            payload: The notification payload
            
        Returns:
            bool: True if Slack message was sent successfully
        """
        # TODO: Implement actual Slack webhook integration
        logger = logging.getLogger('notifications.slack')
        logger.info(f"Slack notification would be sent for: {payload.event_type.value}")
        return True
    
    def is_enabled(self) -> bool:
        """Check if Slack notifications are enabled."""
        notifications_enabled = getattr(settings, 'ENABLE_NOTIFICATIONS', False)
        slack_provider_enabled = getattr(settings, 'ENABLE_SLACK_NOTIFICATIONS', False)
        
        return notifications_enabled and slack_provider_enabled
