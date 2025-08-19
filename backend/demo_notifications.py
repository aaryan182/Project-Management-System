#!/usr/bin/env python
"""
Demo script to showcase the NotificationService in action.

This script demonstrates:
1. Task assignment notifications
2. Task completion notifications
3. Multiple provider handling
4. Environment flag toggling

Run with: python demo_notifications.py
"""

import os
import sys
import django
from pathlib import Path

# Add the backend directory to Python path
backend_dir = Path(__file__).resolve().parent
sys.path.append(str(backend_dir))

# Set up Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'server.settings.dev')
django.setup()

from django.contrib.auth.models import User
from core.models import Organization, Project, Task
from core.notifications.base import notification_service


def create_test_data():
    """Create test data for the demo."""
    # Create organization
    org, _ = Organization.objects.get_or_create(
        slug='demo-org',
        defaults={
            'name': 'Demo Organization',
            'description': 'Demo organization for notification testing'
        }
    )
    
    # Create project
    project, _ = Project.objects.get_or_create(
        name='Demo Project',
        organization=org,
        defaults={
            'description': 'Demo project for notification testing'
        }
    )
    
    # Create users
    user1, _ = User.objects.get_or_create(
        username='alice',
        defaults={
            'email': 'alice@example.com',
            'first_name': 'Alice',
            'last_name': 'Developer'
        }
    )
    
    user2, _ = User.objects.get_or_create(
        username='bob',
        defaults={
            'email': 'bob@example.com',
            'first_name': 'Bob',
            'last_name': 'Manager'
        }
    )
    
    return org, project, user1, user2


def demo_task_assignment():
    """Demonstrate task assignment notifications."""
    print("\n" + "="*60)
    print("🎯 DEMO: Task Assignment Notifications")
    print("="*60)
    
    org, project, alice, bob = create_test_data()
    
    # Create unassigned task
    print("\n1. Creating unassigned task...")
    task = Task.objects.create(
        title="Implement user authentication",
        description="Add JWT-based authentication to the API",
        project=project,
        created_by=alice,
        priority=1  # High priority
    )
    print(f"   ✅ Created task: {task.title}")
    
    # Assign task to Bob
    print("\n2. Assigning task to Bob...")
    print("   📧 This should trigger a TASK_ASSIGNED notification:")
    task.assigned_to = bob
    task.save()
    print(f"   ✅ Task assigned to: {bob.username}")
    
    # Reassign to Alice
    print("\n3. Reassigning task to Alice...")
    print("   📧 This should trigger another TASK_ASSIGNED notification:")
    task.assigned_to = alice
    task.save()
    print(f"   ✅ Task reassigned to: {alice.username}")
    
    return task


def demo_task_completion():
    """Demonstrate task completion notifications."""
    print("\n" + "="*60)
    print("🎯 DEMO: Task Completion Notifications")
    print("="*60)
    
    org, project, alice, bob = create_test_data()
    
    # Create assigned task
    print("\n1. Creating assigned task...")
    task = Task.objects.create(
        title="Fix critical bug in payment system",
        description="Resolve issue with payment processing",
        project=project,
        created_by=alice,
        assigned_to=bob,
        status=Task.Status.IN_PROGRESS,
        priority=1
    )
    print(f"   ✅ Created task: {task.title}")
    print(f"   ✅ Assigned to: {bob.username}")
    print(f"   ✅ Status: {task.get_status_display()}")
    
    # Complete the task
    print("\n2. Marking task as DONE...")
    print("   📧 This should trigger a TASK_COMPLETED notification:")
    task.status = Task.Status.DONE
    task.save()
    print(f"   ✅ Task completed by: {bob.username}")
    
    return task


def demo_multiple_changes():
    """Demonstrate multiple changes in single save."""
    print("\n" + "="*60)
    print("🎯 DEMO: Multiple Changes in Single Save")
    print("="*60)
    
    org, project, alice, bob = create_test_data()
    
    # Create unassigned, incomplete task
    print("\n1. Creating unassigned, incomplete task...")
    task = Task.objects.create(
        title="Optimize database queries",
        description="Improve performance of slow queries",
        project=project,
        created_by=alice,
        status=Task.Status.TODO,
        priority=2
    )
    print(f"   ✅ Created task: {task.title}")
    
    # Assign and complete in single save
    print("\n2. Assigning AND completing task in single operation...")
    print("   📧 This should trigger BOTH assignment and completion notifications:")
    task.assigned_to = bob
    task.status = Task.Status.DONE
    task.save()
    print(f"   ✅ Task assigned to AND completed by: {bob.username}")
    
    return task


def demo_irrelevant_changes():
    """Demonstrate that irrelevant changes don't trigger notifications."""
    print("\n" + "="*60)
    print("🎯 DEMO: Irrelevant Changes (No Notifications)")
    print("="*60)
    
    org, project, alice, bob = create_test_data()
    
    # Create assigned task
    print("\n1. Creating assigned task...")
    task = Task.objects.create(
        title="Update documentation",
        description="Update API documentation",
        project=project,
        created_by=alice,
        assigned_to=bob,
        status=Task.Status.IN_PROGRESS,
        priority=3
    )
    print(f"   ✅ Created task: {task.title}")
    print(f"   ✅ Assigned to: {bob.username}")
    
    # Make irrelevant changes
    print("\n2. Making irrelevant changes (description, priority)...")
    print("   📧 These changes should NOT trigger notifications:")
    
    task.description = "Update comprehensive API documentation with examples"
    task.save()
    print("   ✅ Updated description")
    
    task.priority = 2
    task.save()
    print("   ✅ Changed priority")
    
    import datetime
    from django.utils import timezone
    task.due_date = timezone.now() + datetime.timedelta(days=7)
    task.save()
    print("   ✅ Set due date")
    
    print("   ✅ No notifications should have been sent!")
    
    return task


def show_notification_providers():
    """Show registered notification providers."""
    print("\n" + "="*60)
    print("📋 REGISTERED NOTIFICATION PROVIDERS")
    print("="*60)
    
    providers = notification_service.get_providers()
    for provider in providers:
        name = provider.__class__.__name__
        enabled = provider.is_enabled()
        status = "✅ ENABLED" if enabled else "❌ DISABLED"
        print(f"   {name}: {status}")
    
    if not providers:
        print("   ⚠️  No providers registered!")


def main():
    """Run the notification system demo."""
    print("🚀 NotificationService Demo")
    print("=" * 60)
    print("This demo showcases the notification system by:")
    print("- Creating tasks and triggering notifications")
    print("- Demonstrating assignment and completion events")
    print("- Showing provider management")
    print("- Testing edge cases")
    
    # Show providers
    show_notification_providers()
    
    # Run demos
    demo_task_assignment()
    demo_task_completion()
    demo_multiple_changes()
    demo_irrelevant_changes()
    
    print("\n" + "="*60)
    print("✨ Demo Complete!")
    print("="*60)
    print("Check the console output above for notification logs.")
    print("The MockNotificationProvider logs detailed information")
    print("about each notification that was sent.")
    print("\nTo test with different providers:")
    print("1. Update environment variables in .env")
    print("2. Enable/disable specific providers")
    print("3. Re-run this demo")


if __name__ == '__main__':
    main()
