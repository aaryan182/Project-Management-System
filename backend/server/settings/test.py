"""
Test settings for Django project management API
"""
from .base import *

# Override database for testing
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': ':memory:',
    }
}

# Disable unnecessary features during testing
PASSWORD_HASHERS = [
    'django.contrib.auth.hashers.MD5PasswordHasher',
]

# Make tests faster
MIGRATION_MODULES = {
    'core': None,
}

# Ensure notifications are enabled for testing
ENABLE_NOTIFICATIONS = True
ENABLE_MOCK_NOTIFICATIONS = True
ENABLE_EMAIL_NOTIFICATIONS = False
ENABLE_SLACK_NOTIFICATIONS = False
