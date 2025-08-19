"""
GraphQL middleware for organization-based multi-tenancy
"""
from django.http import JsonResponse
from django.core.exceptions import ObjectDoesNotExist
from .models import Organization


class OrganizationMiddleware:
    """
    Middleware that reads X-Org-Slug header, resolves the Organization,
    and stores it in the request context for GraphQL operations.
    """
    
    def __init__(self, get_response):
        self.get_response = get_response
    
    def __call__(self, request):
        # Only process GraphQL requests
        if request.path.startswith('/graphql'):
            # Check for X-Org-Slug header
            org_slug = request.headers.get('X-Org-Slug')
            
            if not org_slug:
                return JsonResponse({
                    'errors': [{
                        'message': 'X-Org-Slug header is required',
                        'extensions': {
                            'code': 'UNAUTHORIZED',
                            'exception': {
                                'stacktrace': ['Organization slug header missing']
                            }
                        }
                    }]
                }, status=401)
            
            # Resolve organization by slug
            try:
                organization = Organization.objects.get(slug=org_slug, is_active=True)
                # Store organization in request for GraphQL context
                request.organization = organization
            except ObjectDoesNotExist:
                return JsonResponse({
                    'errors': [{
                        'message': f'Organization with slug "{org_slug}" not found',
                        'extensions': {
                            'code': 'NOT_FOUND',
                            'exception': {
                                'stacktrace': [f'Invalid organization slug: {org_slug}']
                            }
                        }
                    }]
                }, status=404)
        
        response = self.get_response(request)
        return response


def get_org_context(info):
    """
    Helper function to get organization from GraphQL info context.
    
    Args:
        info: GraphQL resolve info object
        
    Returns:
        Organization: The organization from the request context
        
    Raises:
        AttributeError: If organization is not found in context
    """
    if hasattr(info.context, 'organization'):
        return info.context.organization
    raise AttributeError('Organization not found in request context')


def assert_in_org(queryset, ctx):
    """
    Helper function to filter queryset by organization and ensure
    resources belong to the organization context.
    
    Args:
        queryset: Django QuerySet to filter
        ctx: Organization context from get_org_context()
        
    Returns:
        QuerySet: Filtered queryset scoped to organization
    """
    # For Organization queryset, filter by ID
    if queryset.model == Organization:
        return queryset.filter(id=ctx.id)
    
    # For Project queryset, filter by organization
    elif hasattr(queryset.model, 'organization'):
        return queryset.filter(organization=ctx)
    
    # For Task queryset, filter through project's organization
    elif hasattr(queryset.model, 'project'):
        return queryset.filter(project__organization=ctx)
    
    # For TaskComment queryset, filter through task's project's organization
    elif hasattr(queryset.model, 'task'):
        return queryset.filter(task__project__organization=ctx)
    
    # If no organization relationship found, return empty queryset
    return queryset.none()
