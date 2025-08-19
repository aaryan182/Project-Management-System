"""
Development settings for Django 4 project management API
"""
from .base import *

# SECURITY WARNING: don't run with debug turned on in production!
DEBUG = True

ALLOWED_HOSTS = config('ALLOWED_HOSTS', default='localhost,127.0.0.1,0.0.0.0').split(',')

# CORS settings for development
CORS_ALLOWED_ORIGINS = config('CORS_ALLOWED_ORIGINS', default='http://localhost:3000,http://127.0.0.1:3000').split(',')
CORS_ALLOW_CREDENTIALS = config('CORS_ALLOW_CREDENTIALS', default=True, cast=bool)

# Add CORS middleware for development
MIDDLEWARE.insert(2, 'corsheaders.middleware.CorsMiddleware')

# Development-specific logging
LOGGING['root']['level'] = 'DEBUG'

# Development-specific database settings
DATABASES['default']['OPTIONS'] = {
    'sslmode': 'disable',
}
