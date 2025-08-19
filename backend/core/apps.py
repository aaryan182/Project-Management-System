from django.apps import AppConfig


class CoreConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'core'
    
    def ready(self):
        """Called when Django starts up. Import signals here."""
        # Import notification signals to ensure they're connected
        from core.notifications import signals
        
        # Initialize and register notification providers
        from core.notifications.base import notification_service
        from core.notifications.providers import (
            MockNotificationProvider,
            EmailNotificationProvider,
            SlackNotificationProvider
        )
        
        # Register providers
        notification_service.register_provider(MockNotificationProvider())
        notification_service.register_provider(EmailNotificationProvider())
        notification_service.register_provider(SlackNotificationProvider())