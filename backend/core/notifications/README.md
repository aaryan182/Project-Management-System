# NotificationService Documentation

## Overview

The NotificationService provides a flexible, extensible system for sending notifications when specific task events occur in the project management system. The system uses Django signals to trigger notifications and supports multiple notification providers.

## Architecture

```
Django Signals → NotificationService → Providers (Mock, Email, Slack, etc.)
```

### Core Components

1. **NotificationService**: Central service that manages providers and sends notifications
2. **NotificationProvider**: Abstract base class for implementing different notification channels
3. **NotificationPayload**: Standardized data structure for all notifications
4. **Django Signals**: Automatic triggering when tasks are assigned or completed

## Supported Events

- **TASK_ASSIGNED**: Triggered when a task is assigned to a user
- **TASK_COMPLETED**: Triggered when a task status changes to DONE

## Configuration

### Environment Variables

Add these to your `.env` file:

```bash
# Notification Settings
ENABLE_NOTIFICATIONS=True
ENABLE_MOCK_NOTIFICATIONS=True
ENABLE_EMAIL_NOTIFICATIONS=False
ENABLE_SLACK_NOTIFICATIONS=False
```

### Django Settings

The notification system is configured in `settings/base.py`:

```python
# Notification Configuration
ENABLE_NOTIFICATIONS = config('ENABLE_NOTIFICATIONS', default=True, cast=bool)
ENABLE_MOCK_NOTIFICATIONS = config('ENABLE_MOCK_NOTIFICATIONS', default=True, cast=bool)
ENABLE_EMAIL_NOTIFICATIONS = config('ENABLE_EMAIL_NOTIFICATIONS', default=False, cast=bool)
ENABLE_SLACK_NOTIFICATIONS = config('ENABLE_SLACK_NOTIFICATIONS', default=False, cast=bool)
```

## Usage

### Automatic Notifications

Notifications are triggered automatically via Django signals when:

1. A task is assigned to a user (task.assigned_to changes)
2. A task is marked as DONE (task.status changes to DONE)

### Manual Notifications

You can also send notifications manually:

```python
from core.notifications.base import notification_service, NotificationPayload, NotificationEventType

# Create a payload
payload = NotificationPayload(
    event_type=NotificationEventType.TASK_ASSIGNED,
    task_id=123,
    task_title="Important Task",
    project_name="My Project",
    organization_name="My Organization",
    assigned_user=user,
    metadata={"priority": "high"}
)

# Send notification
results = notification_service.send_notification(payload)
print(results)  # {'MockNotificationProvider': True, 'EmailNotificationProvider': False, ...}
```

## Providers

### MockNotificationProvider

Logs notification payloads to the console. Perfect for development and testing.

**Features:**

- Detailed logging with formatted output
- Includes full JSON payload
- Enabled by default in development

**Example Output:**

```
📧 NOTIFICATION SENT:
   Event Type: task_assigned
   Task: Complete user interface (ID: 123)
   Project: Frontend Development
   Organization: Acme Corp
   Assigned User: john.doe
   Completed By: None
   Full Payload: {...}
```

### EmailNotificationProvider

Placeholder for email notifications (ready for implementation).

**To Implement:**

- Configure Django email backend
- Create HTML email templates
- Add recipient logic

### SlackNotificationProvider

Placeholder for Slack notifications (ready for implementation).

**To Implement:**

- Add Slack webhook URL configuration
- Create message formatting
- Handle Slack API responses

## Adding New Providers

1. **Create Provider Class:**

```python
from core.notifications.base import NotificationProvider, NotificationPayload

class CustomNotificationProvider(NotificationProvider):
    def send_notification(self, payload: NotificationPayload) -> bool:
        # Your implementation here
        return True

    def is_enabled(self) -> bool:
        return getattr(settings, 'ENABLE_CUSTOM_NOTIFICATIONS', False)
```

2. **Register Provider:**

Add to `core/apps.py`:

```python
from core.notifications.providers import CustomNotificationProvider

def ready(self):
    # ... existing code ...
    notification_service.register_provider(CustomNotificationProvider())
```

3. **Add Configuration:**

Update settings:

```python
ENABLE_CUSTOM_NOTIFICATIONS = config('ENABLE_CUSTOM_NOTIFICATIONS', default=False, cast=bool)
```

## Testing

### Running Tests

```bash
python manage.py test core.test_notifications --settings=server.settings.test -v 2
```

### Test Coverage

The test suite covers:

- ✅ NotificationService provider management
- ✅ Automatic signal triggering
- ✅ Exactly-once notification delivery
- ✅ Multiple event handling
- ✅ Provider enable/disable functionality
- ✅ Edge cases (reassignment, status changes)

### Test Examples

```python
@patch.object(notification_service, 'send_notification')
def test_task_assignment_notification_called_once(self, mock_send):
    """Test that assignment notification is called exactly once."""
    task = Task.objects.create(
        title="Test Task",
        project=self.project,
        created_by=self.user1
    )

    task.assigned_to = self.user2
    task.save()

    self.assertEqual(mock_send.call_count, 1)
```

## Signal Implementation

### How It Works

1. **pre_save signal**: Stores the previous state of the task
2. **post_save signal**: Compares current state with previous state
3. **Trigger Logic**: Sends notifications only when relevant fields change

### Key Features

- **Exactly Once**: Each event triggers exactly one notification
- **Change Detection**: Only sends notifications when relevant fields change
- **Error Handling**: Notification failures don't crash task saves
- **State Management**: Tracks previous task state to detect changes

## Error Handling

### Graceful Degradation

- Notification failures don't impact core task functionality
- Failed providers are logged but don't stop other providers
- Database operations continue even if notifications fail

### Logging

All notification activities are logged:

```python
# Successful notifications
logger.info("📧 NOTIFICATION SENT: ...")

# Failed notifications
logger.error("Error sending notification via {provider}: {error}")
```

## Performance Considerations

### Efficient Operation

- Minimal database queries (uses existing task data)
- Asynchronous-ready design (providers can be made async)
- No N+1 query problems
- Clean separation from core business logic

### Scalability

- Provider pattern allows easy scaling
- Can add queue-based providers for high volume
- Stateless design supports horizontal scaling

## Security

### Data Protection

- Only necessary task information included in payloads
- User data properly structured and controlled
- No sensitive information in logs (configurable)

### Access Control

- Respects existing organization-based access control
- No cross-organization data leakage
- Provider-level enable/disable controls

## Future Enhancements

### Planned Features

1. **Queue-based Delivery**: Use Celery for async notification delivery
2. **Email Templates**: Rich HTML email notifications
3. **Slack Integration**: Full Slack webhook support
4. **User Preferences**: Per-user notification settings
5. **Digest Notifications**: Daily/weekly notification summaries
6. **Webhook Support**: Generic webhook notifications for integrations

### Extension Points

The system is designed for easy extension:

- Custom event types
- Complex notification rules
- User-specific preferences
- Integration with external systems
- Advanced templating systems

## Troubleshooting

### Common Issues

**Notifications not sending:**

1. Check `ENABLE_NOTIFICATIONS=True` in environment
2. Verify specific provider is enabled
3. Check logs for error messages

**Multiple notifications for same event:**

1. Verify signal handler state management
2. Check for duplicate provider registrations
3. Review test scenarios for edge cases

**Provider not working:**

1. Verify provider is registered in `apps.py`
2. Check provider's `is_enabled()` method
3. Review provider-specific configuration

### Debug Mode

Enable detailed logging:

```python
LOGGING = {
    'loggers': {
        'notifications': {
            'level': 'DEBUG',
            'handlers': ['console'],
        },
    },
}
```

This will show detailed information about notification processing, provider states, and signal handling.
