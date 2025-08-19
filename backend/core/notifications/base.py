"""
NotificationService base classes and interfaces.
"""
from abc import ABC, abstractmethod
from typing import Dict, Any, Optional
from enum import Enum
from dataclasses import dataclass
from django.contrib.auth.models import User


class NotificationEventType(Enum):
    """Types of notification events that can be triggered."""
    TASK_ASSIGNED = "task_assigned"
    TASK_COMPLETED = "task_completed"


@dataclass
class NotificationPayload:
    """Standard payload structure for all notification events."""
    event_type: NotificationEventType
    task_id: int
    task_title: str
    project_name: str
    organization_name: str
    assigned_user: Optional[User] = None
    completed_by_user: Optional[User] = None
    metadata: Optional[Dict[str, Any]] = None

    def to_dict(self) -> Dict[str, Any]:
        """Convert payload to dictionary for serialization."""
        return {
            'event_type': self.event_type.value,
            'task_id': self.task_id,
            'task_title': self.task_title,
            'project_name': self.project_name,
            'organization_name': self.organization_name,
            'assigned_user': {
                'id': self.assigned_user.id,
                'username': self.assigned_user.username,
                'email': self.assigned_user.email,
            } if self.assigned_user else None,
            'completed_by_user': {
                'id': self.completed_by_user.id,
                'username': self.completed_by_user.username,
                'email': self.completed_by_user.email,
            } if self.completed_by_user else None,
            'metadata': self.metadata or {},
        }


class NotificationProvider(ABC):
    """Abstract base class for notification providers."""

    @abstractmethod
    def send_notification(self, payload: NotificationPayload) -> bool:
        """
        Send a notification with the given payload.
        
        Args:
            payload: The notification payload to send
            
        Returns:
            bool: True if notification was sent successfully, False otherwise
        """
        pass

    @abstractmethod
    def is_enabled(self) -> bool:
        """
        Check if this notification provider is enabled.
        
        Returns:
            bool: True if provider is enabled, False otherwise
        """
        pass


class NotificationService:
    """
    Central notification service that manages multiple providers.
    """
    
    def __init__(self):
        self._providers: list[NotificationProvider] = []
    
    def register_provider(self, provider: NotificationProvider) -> None:
        """Register a notification provider."""
        if provider not in self._providers:
            self._providers.append(provider)
    
    def unregister_provider(self, provider: NotificationProvider) -> None:
        """Unregister a notification provider."""
        if provider in self._providers:
            self._providers.remove(provider)
    
    def send_notification(self, payload: NotificationPayload) -> Dict[str, bool]:
        """
        Send notification to all enabled providers.
        
        Args:
            payload: The notification payload to send
            
        Returns:
            Dict[str, bool]: Results of each provider attempt
        """
        results = {}
        
        for provider in self._providers:
            if provider.is_enabled():
                try:
                    success = provider.send_notification(payload)
                    results[provider.__class__.__name__] = success
                except Exception as e:
                    # Log the error but don't crash
                    import logging
                    logger = logging.getLogger(__name__)
                    logger.error(f"Error sending notification via {provider.__class__.__name__}: {e}")
                    results[provider.__class__.__name__] = False
            else:
                results[provider.__class__.__name__] = False  # Provider disabled
        
        return results
    
    def get_providers(self) -> list[NotificationProvider]:
        """Get list of registered providers."""
        return self._providers.copy()


# Global notification service instance
notification_service = NotificationService()
