"""
Django signals for triggering notifications on task events.
"""
from django.db.models.signals import post_save, pre_save
from django.dispatch import receiver
from django.contrib.auth.models import User
from core.models import Task
from .base import NotificationPayload, NotificationEventType, notification_service


class TaskSignalHandler:
    """Handler class for task-related signals to ensure clean state management."""
    
    def __init__(self):
        self._previous_states = {}
    
    def get_task_key(self, task_id: int) -> str:
        """Generate a unique key for tracking task state."""
        return f"task_{task_id}"
    
    def store_previous_state(self, task: Task) -> None:
        """Store the previous state of a task before saving."""
        key = self.get_task_key(task.id)
        self._previous_states[key] = {
            'status': task.status,
            'assigned_to_id': task.assigned_to_id,
        }
    
    def get_previous_state(self, task: Task) -> dict:
        """Get the previous state of a task."""
        key = self.get_task_key(task.id)
        return self._previous_states.get(key, {
            'status': None,
            'assigned_to_id': None,
        })
    
    def clear_previous_state(self, task: Task) -> None:
        """Clear the stored previous state for a task."""
        key = self.get_task_key(task.id)
        self._previous_states.pop(key, None)


# Global signal handler instance
task_signal_handler = TaskSignalHandler()


@receiver(pre_save, sender=Task)
def store_task_previous_state(sender, instance, **kwargs):
    """
    Store the previous state of a task before it's saved.
    This allows us to detect changes in post_save.
    """
    if instance.pk:  # Only for existing tasks
        try:
            previous_task = Task.objects.get(pk=instance.pk)
            task_signal_handler.store_previous_state(previous_task)
        except Task.DoesNotExist:
            # Task doesn't exist yet, so no previous state
            pass


@receiver(post_save, sender=Task)
def task_notification_trigger(sender, instance, created, **kwargs):
    """
    Trigger notifications when a task is assigned or marked as DONE.
    
    This signal fires after a Task is saved and checks for:
    1. Task assignment changes (when assigned_to changes)
    2. Task completion (when status changes to DONE)
    """
    try:
        # Get previous state
        previous_state = task_signal_handler.get_previous_state(instance)
        
        # Check for task assignment (only if task was assigned to someone new)
        if (instance.assigned_to_id and 
            previous_state.get('assigned_to_id') != instance.assigned_to_id):
            
            _send_task_assigned_notification(instance)
        
        # Check for task completion (only if status changed to DONE)
        if (instance.status == Task.Status.DONE and 
            previous_state.get('status') != Task.Status.DONE):
            
            _send_task_completed_notification(instance)
        
        # Clean up stored state
        task_signal_handler.clear_previous_state(instance)
        
    except Exception as e:
        # Log error but don't crash the save operation
        import logging
        logger = logging.getLogger('notifications')
        logger.error(f"Error in task notification signal: {e}")


def _send_task_assigned_notification(task: Task) -> None:
    """Send notification for task assignment."""
    payload = NotificationPayload(
        event_type=NotificationEventType.TASK_ASSIGNED,
        task_id=task.id,
        task_title=task.title,
        project_name=task.project.name,
        organization_name=task.project.organization.name,
        assigned_user=task.assigned_to,
        metadata={
            'task_priority': task.get_priority_display(),
            'task_status': task.get_status_display(),
            'due_date': task.due_date.isoformat() if task.due_date else None,
            'project_id': task.project.id,
            'organization_id': task.project.organization.id,
        }
    )
    
    notification_service.send_notification(payload)


def _send_task_completed_notification(task: Task) -> None:
    """Send notification for task completion."""
    # For completion, we use the assigned user as the one who completed it
    # In a real app, you might track who actually marked it as done
    completed_by = task.assigned_to or task.created_by
    
    payload = NotificationPayload(
        event_type=NotificationEventType.TASK_COMPLETED,
        task_id=task.id,
        task_title=task.title,
        project_name=task.project.name,
        organization_name=task.project.organization.name,
        completed_by_user=completed_by,
        metadata={
            'task_priority': task.get_priority_display(),
            'completed_at': task.completed_at.isoformat() if task.completed_at else None,
            'due_date': task.due_date.isoformat() if task.due_date else None,
            'project_id': task.project.id,
            'organization_id': task.project.organization.id,
            'was_overdue': task.due_date and task.completed_at and task.completed_at.date() > task.due_date if task.due_date and task.completed_at else False,
        }
    )
    
    notification_service.send_notification(payload)
