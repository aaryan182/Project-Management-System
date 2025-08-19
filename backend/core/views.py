"""
Core views for the project management API
"""
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods


@csrf_exempt
@require_http_methods(["GET"])
def health_check(request):
    """
    Simple health check endpoint
    Returns 200 OK if the service is running
    """
    return JsonResponse({
        'status': 'healthy',
        'service': 'project-management-api',
        'version': '1.0.0'
    })
