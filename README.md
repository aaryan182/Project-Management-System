# Project Management System

A modern, full-stack project management application built with Django/GraphQL backend and React frontend, featuring multi-tenant organization support, real-time task management, and comprehensive notification systems.

## 🏗️ Architecture Overview

```mermaid
graph TB
    %% Frontend Layer
    subgraph "Frontend (React + TypeScript)"
        UI["React Components<br/>- Projects Management<br/>- Task Board/List Views<br/>- Comments System"]
        Apollo["Apollo Client<br/>- GraphQL Client<br/>- Optimistic Updates<br/>- Cache Management"]
        Router["React Router<br/>- Navigation<br/>- Organization Context"]
    end

    %% Backend Layer
    subgraph "Backend (Django + GraphQL)"
        MW["Organization Middleware<br/>X-Org-Slug Header<br/>Multi-tenant Scoping"]
        GraphQL["GraphQL API<br/>- Queries & Mutations<br/>- Validation & Errors<br/>- Cursor Pagination"]
        Models["Django Models<br/>Organization → Project<br/>→ Task → Comments"]
        Notifications["NotificationService<br/>- Task Assignment<br/>- Task Completion<br/>- Extensible Providers"]
    end

    %% Database Layer
    subgraph "Data Layer"
        PG["PostgreSQL<br/>- ACID Transactions<br/>- Relational Data<br/>- Indexes & Constraints"]
        Redis["Redis<br/>- Caching<br/>- Session Storage"]
    end

    %% External Services
    subgraph "External Services"
        Email["Email Provider<br/>(Future)"]
        Slack["Slack Integration<br/>(Future)"]
        Mock["Mock Provider<br/>(Development)"]
    end

    %% Request Flow
    UI -->|GraphQL Requests<br/>+ X-Org-Slug| MW
    Apollo --> UI
    Router --> UI

    MW -->|Organization Context| GraphQL
    GraphQL -->|ORM Queries| Models
    Models -->|Database Operations| PG
    GraphQL -->|Caching| Redis

    Models -->|Task Events| Notifications
    Notifications --> Email
    Notifications --> Slack
    Notifications --> Mock

    %% Data Flow Annotations
    MW -.->|"1. Extract X-Org-Slug<br/>2. Resolve Organization<br/>3. Inject Context"| GraphQL
    GraphQL -.->|"1. Auto-scope Queries<br/>2. Validate Mutations<br/>3. Return Scoped Data"| Models
    Models -.->|"1. Trigger Signals<br/>2. Send Notifications<br/>3. Log Events"| Notifications

    %% Styling
    classDef frontend fill:#e1f5fe
    classDef backend fill:#f3e5f5
    classDef database fill:#e8f5e8
    classDef external fill:#fff3e0

    class UI,Apollo,Router frontend
    class MW,GraphQL,Models,Notifications backend
    class PG,Redis database
    class Email,Slack,Mock external
```

## 🚀 Quick Start

### Prerequisites

- Docker & Docker Compose
- Make (optional, for convenience commands)
- Node.js 18+ (for local frontend development)
- Python 3.11+ (for local backend development)

### Development Setup

1. **Clone and Setup Environment**

   ```bash
   git clone <repository-url>
   cd project-management

   # Copy environment files
   cp backend/env.example backend/.env
   cp frontend/env.example frontend/.env
   ```

2. **Start with Docker (Recommended)**

   ```bash
   # Complete development setup
   make setup-dev

   # Or manually:
   docker-compose up -d --build
   docker-compose exec backend python manage.py migrate
   ```

3. **Access the Application**
   - **Frontend**: http://localhost:3000
   - **Backend GraphQL**: http://localhost:8000/graphql/
   - **Database**: localhost:5432 (postgres/postgres)

### Production Setup

1. **Configure Production Environment**

   ```bash
   # Create production environment file
   cp env.prod.example .env.prod
   # Edit .env.prod with your production values
   ```

2. **Deploy with Docker Compose**
   ```bash
   make prod
   # Or manually:
   docker-compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
   ```

## 🌐 Environment Configuration

### Backend Environment Variables

Key variables in `backend/.env`:

```bash
# Database
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/project_management
DB_HOST=localhost
DB_PORT=5432
DB_NAME=project_management
DB_USER=postgres
DB_PASSWORD=postgres

# Django Settings
DEBUG=True
SECRET_KEY=your-secret-key-here-change-in-production
ALLOWED_HOSTS=localhost,127.0.0.1,0.0.0.0

# CORS Settings
CORS_ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
CORS_ALLOW_CREDENTIALS=True

# Notification Settings
ENABLE_NOTIFICATIONS=True
ENABLE_MOCK_NOTIFICATIONS=True
ENABLE_EMAIL_NOTIFICATIONS=False
ENABLE_SLACK_NOTIFICATIONS=False
```

### Frontend Environment Variables

Key variables in `frontend/.env`:

```bash
# API Configuration
VITE_GRAPHQL_ENDPOINT=http://localhost:8000/graphql/
REACT_APP_API_URL=http://localhost:8000
REACT_APP_API_VERSION=v1

# Application Settings
REACT_APP_NAME=Project Management
NODE_ENV=development
REACT_APP_ENV=development
```

## 🛠️ Development Commands

### Using Make (Recommended)

```bash
# Development
make dev              # Start development environment
make dev-detach       # Start in background
make dev-logs         # View logs
make dev-stop         # Stop all services
make dev-clean        # Clean up containers and volumes

# Database
make migrate          # Run migrations
make makemigrations   # Create new migrations
make superuser        # Create Django superuser
make db-shell         # Access database shell

# Utilities
make shell-backend    # Access backend container
make shell-frontend   # Access frontend container
make health           # Check service health
make help             # Show all commands
```

### Manual Docker Commands

```bash
# Start services
docker-compose up -d --build

# View logs
docker-compose logs -f [service_name]

# Execute commands in containers
docker-compose exec backend python manage.py [command]
docker-compose exec frontend npm [command]

# Access shells
docker-compose exec backend bash
docker-compose exec frontend sh
docker-compose exec postgres psql -U postgres -d project_management
```

### Local Development (Without Docker)

#### Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

#### Frontend

```bash
cd frontend
npm install
npm run dev
```

## 🔗 API Documentation

### Multi-Tenancy with Organization Headers

**All GraphQL requests must include the organization header:**

```bash
X-Org-Slug: your-organization-slug
```

This header:

- Identifies which organization the request belongs to
- Automatically scopes all queries/mutations to that organization
- Prevents cross-organization data access
- Returns `401 UNAUTHORIZED` if missing
- Returns `404 NOT_FOUND` if organization slug is invalid

### Key GraphQL Operations

#### Core Queries

```graphql
# Get projects with statistics
query GetProjects($first: Int, $after: String, $status: ProjectStatusEnum) {
  projects(first: $first, after: $after, status: $status) {
    edges {
      node {
        id
        name
        description
        status
        statistics {
          taskCount
          completedTasks
          completionRate
        }
        startDate
        endDate
        createdAt
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}

# Get tasks with filtering
query GetTasks($first: Int, $projectId: ID, $status: TaskStatusEnum, $assignedToId: ID) {
  tasks(first: $first, projectId: $projectId, status: $status, assignedToId: $assignedToId) {
    edges {
      node {
        id
        title
        description
        status
        priority
        assignedTo {
          id
          username
        }
        dueDate
        project {
          id
          name
        }
      }
    }
  }
}

# Get task comments with pagination
query GetTaskComments($taskId: ID!, $first: Int, $after: String) {
  taskComments(taskId: $taskId, first: $first, after: $after) {
    edges {
      node {
        id
        content
        author {
          id
          username
        }
        createdAt
        updatedAt
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
```

#### Core Mutations

```graphql
# Create project
mutation CreateProject($input: ProjectInput!) {
  createProject(input: $input) {
    project {
      id
      name
      status
      organization {
        id
        name
      }
    }
    errors {
      code
      message
      field
    }
  }
}

# Update task status (triggers notifications)
mutation UpdateTask($id: ID!, $input: TaskInput!) {
  updateTask(id: $id, input: $input) {
    task {
      id
      status
      completedAt
    }
    errors {
      code
      message
      field
    }
  }
}

# Add task comment
mutation AddTaskComment($input: TaskCommentInput!) {
  addTaskComment(input: $input) {
    comment {
      id
      content
      author {
        id
        username
      }
      createdAt
    }
    errors {
      code
      message
      field
    }
  }
}
```

#### Input Types

```graphql
input ProjectInput {
  organizationId: ID!
  name: String!
  description: String
  status: ProjectStatusEnum
  startDate: Date
  endDate: Date
}

input TaskInput {
  projectId: ID!
  title: String!
  description: String
  status: TaskStatusEnum
  priority: TaskPriorityEnum
  assignedToId: ID
  dueDate: DateTime
}

input TaskCommentInput {
  taskId: ID!
  content: String!
}
```

#### Enums

```graphql
enum ProjectStatusEnum {
  ACTIVE
  COMPLETED
  ON_HOLD
}

enum TaskStatusEnum {
  TODO
  IN_PROGRESS
  DONE
}

enum TaskPriorityEnum {
  HIGH # Value: 1
  MEDIUM # Value: 2
  LOW # Value: 3
}

enum ErrorCode {
  VALIDATION_ERROR
  NOT_FOUND
  PERMISSION_DENIED
  INTERNAL_ERROR
  UNAUTHORIZED
  FORBIDDEN
}
```

### API Usage Examples

```bash
# Using curl with organization header
curl -X POST http://localhost:8000/graphql/ \
  -H "Content-Type: application/json" \
  -H "X-Org-Slug: my-company" \
  -d '{
    "query": "query { projects(first: 10) { edges { node { id name } } } }"
  }'

# Create a new project
curl -X POST http://localhost:8000/graphql/ \
  -H "Content-Type: application/json" \
  -H "X-Org-Slug: my-company" \
  -d '{
    "query": "mutation($input: ProjectInput!) { createProject(input: $input) { project { id name } errors { code message } } }",
    "variables": {
      "input": {
        "organizationId": "1",
        "name": "New Project",
        "description": "Project description",
        "status": "ACTIVE"
      }
    }
  }'
```

## 🧪 Testing

### Backend Testing

```bash
# Run all tests
docker-compose exec backend pytest

# Run with coverage
docker-compose exec backend pytest --cov=core

# Run specific test categories
docker-compose exec backend pytest -m graphql
docker-compose exec backend pytest -m integration

# Local testing (with venv activated)
cd backend
pytest
pytest --cov=core --cov-report=html
```

### Frontend Testing

```bash
# Run all tests
docker-compose exec frontend npm test

# Run tests in watch mode
docker-compose exec frontend npm run test

# Run with UI
docker-compose exec frontend npm run test:ui

# Generate coverage report
docker-compose exec frontend npm run coverage

# Local testing
cd frontend
npm test
npm run test:ui
npm run coverage
```

### E2E Testing

The project includes comprehensive E2E-lite testing:

- **Backend**: GraphQL contract tests with pytest
- **Frontend**: User interaction tests with Vitest + Testing Library
- **Integration**: End-to-end workflows with MSW mocking

Key test areas:

- Multi-tenant organization scoping
- Project CRUD operations with validation
- Task management (board/list views, status updates)
- Comment system with pagination
- Optimistic UI updates and cache management
- Error handling and user feedback

## 🔧 Troubleshooting

### Common Issues

#### 1. Services Won't Start

**Symptoms**: Containers fail to start or exit immediately

**Solutions**:

```bash
# Check service status
docker-compose ps

# View logs
docker-compose logs [service_name]

# Clean and rebuild
make dev-clean
make dev

# Check port conflicts
netstat -tulpn | grep :3000  # Frontend
netstat -tulpn | grep :8000  # Backend
netstat -tulpn | grep :5432  # PostgreSQL
```

#### 2. Database Connection Issues

**Symptoms**: Backend can't connect to PostgreSQL

**Solutions**:

```bash
# Check PostgreSQL health
docker-compose exec postgres pg_isready -U postgres

# Reset database
docker-compose down -v
docker-compose up -d postgres
# Wait for health check, then start backend

# Check environment variables
docker-compose exec backend env | grep DB_

# Manual connection test
docker-compose exec postgres psql -U postgres -d project_management -c "\l"
```

#### 3. GraphQL API Issues

**Symptoms**: GraphQL queries fail or return errors

**Common Causes & Solutions**:

- **Missing X-Org-Slug header**: Add header to all requests
- **Invalid organization slug**: Check organization exists and is active
- **CORS issues**: Verify `CORS_ALLOWED_ORIGINS` in backend/.env
- **Field validation errors**: Check input data matches schema requirements

```bash
# Test GraphQL endpoint
curl -X POST http://localhost:8000/graphql/ \
  -H "Content-Type: application/json" \
  -H "X-Org-Slug: test-org" \
  -d '{"query": "query { health }"}'

# Check GraphQL schema
# Visit http://localhost:8000/graphql/ in browser
```

#### 4. Frontend Build Issues

**Symptoms**: Frontend fails to build or start

**Solutions**:

```bash
# Clear node modules and reinstall
docker-compose exec frontend rm -rf node_modules package-lock.json
docker-compose exec frontend npm install

# Check environment variables
docker-compose exec frontend env | grep VITE_

# Local debugging
cd frontend
npm install
npm run dev
```

#### 5. Permission Issues (Linux/macOS)

**Symptoms**: File permission errors in containers

**Solutions**:

```bash
# Fix ownership issues
sudo chown -R $USER:$USER .

# Docker permission issues
sudo usermod -aG docker $USER
# Logout and login again
```

#### 6. Port Conflicts

**Symptoms**: "Port already in use" errors

**Solutions**:

```bash
# Find processes using ports
lsof -i :3000  # Frontend
lsof -i :8000  # Backend
lsof -i :5432  # PostgreSQL

# Kill processes
kill -9 <PID>

# Use different ports in docker-compose.yml
ports:
  - "3001:3000"  # Frontend
  - "8001:8000"  # Backend
```

### Performance Issues

#### Slow Database Queries

```sql
-- Check slow queries (in database shell)
SELECT query, mean_time, calls
FROM pg_stat_statements
ORDER BY mean_time DESC
LIMIT 10;

-- Check database size
SELECT pg_size_pretty(pg_database_size('project_management'));
```

#### Frontend Performance

```bash
# Bundle analysis
cd frontend
npm run build
npx vite-bundle-analyzer dist/assets/*.js

# Check for memory leaks in Apollo Client cache
# Monitor browser dev tools Memory tab
```

### Debugging Tips

1. **Enable Debug Logging**:

   ```bash
   # Backend
   DEBUG=True in backend/.env

   # Frontend
   REACT_APP_ENABLE_DEBUG_MODE=true in frontend/.env
   ```

2. **Database Debugging**:

   ```bash
   # Access database shell
   make db-shell

   # View all organizations
   SELECT id, name, slug FROM core_organization;

   # Check data scoping
   SELECT p.name, o.slug
   FROM core_project p
   JOIN core_organization o ON p.organization_id = o.id;
   ```

3. **GraphQL Debugging**:

   - Use GraphiQL interface at http://localhost:8000/graphql/
   - Check network tab in browser dev tools
   - Enable Apollo Client dev tools extension

4. **Container Debugging**:

   ```bash
   # Access container shells
   make shell-backend
   make shell-frontend

   # Check container resources
   docker stats

   # View container logs in real-time
   make dev-logs
   ```

## 🎯 Technical Summary

### Key Trade-offs & Design Decisions

#### 1. **Multi-Tenancy Approach**

**Decision**: Header-based organization scoping with middleware

- ✅ **Pros**: Simple client implementation, automatic scoping, clear separation
- ❌ **Cons**: Requires header in every request, potential for header spoofing in dev
- **Alternative Considered**: URL-based tenancy (`/api/org/:slug/graphql`)

#### 2. **GraphQL Over REST**

**Decision**: Single GraphQL endpoint with comprehensive schema

- ✅ **Pros**: Type safety, flexible queries, single endpoint, real-time subscriptions ready
- ❌ **Cons**: Learning curve, caching complexity, potential over-fetching
- **Justification**: Better developer experience and frontend flexibility outweigh complexity

#### 3. **Optimistic UI Updates**

**Decision**: Comprehensive optimistic responses with Apollo Client cache management

- ✅ **Pros**: Instant user feedback, perceived performance, offline-like experience
- ❌ **Cons**: Complex cache management, potential inconsistency on errors
- **Implementation**: Precise cache updates over expensive refetching

#### 4. **Django + GraphQL vs FastAPI**

**Decision**: Django with graphene-django over FastAPI

- ✅ **Pros**: Rich ecosystem, built-in admin, ORM, mature GraphQL integration
- ❌ **Cons**: Heavier framework, more opinionated structure
- **Justification**: Rapid development and built-in features outweigh performance costs

#### 5. **Monorepo Structure**

**Decision**: Single repository with frontend/backend separation

- ✅ **Pros**: Unified development, shared tooling, atomic commits
- ❌ **Cons**: Larger repository, potential build complexity
- **Benefits**: Easier coordination and deployment pipeline

### Current Limitations

1. **Authentication**: JWT authentication planned but not implemented
2. **Real-time Updates**: WebSocket subscriptions not implemented
3. **File Uploads**: File handling not implemented
4. **Advanced Permissions**: Role-based access control not implemented
5. **Audit Logging**: Comprehensive audit trail not implemented
6. **API Rate Limiting**: Request throttling not implemented

### Future Improvements

#### Short-term (Next 3 months)

1. **User Authentication & Authorization**

   ```python
   # JWT-based authentication
   # Role-based permissions (Admin, Manager, Member)
   # Organization member management
   ```

2. **Real-time Features**

   ```javascript
   // GraphQL subscriptions for live updates
   // WebSocket-based notifications
   // Collaborative editing indicators
   ```

3. **Enhanced Notifications**
   ```python
   # Email templates with rich formatting
   # Slack webhook integration
   # User notification preferences
   # Digest notifications
   ```

#### Medium-term (3-6 months)

1. **Advanced Project Management**

   - Gantt charts and timeline views
   - Project templates and workflows
   - Time tracking and reporting
   - Custom fields and metadata

2. **File Management**

   - File uploads and attachments
   - Image preview and processing
   - Version control for documents
   - Integration with cloud storage

3. **Reporting & Analytics**
   - Project progress dashboards
   - Team performance metrics
   - Custom report generation
   - Data export capabilities

#### Long-term (6+ months)

1. **Scalability Improvements**

   ```python
   # Database sharding by organization
   # Redis clustering for cache
   # CDN integration for assets
   # Microservices architecture
   ```

2. **Advanced Features**

   - Mobile applications (React Native)
   - Third-party integrations (Jira, GitHub, Slack)
   - API webhooks for external systems
   - Advanced search with Elasticsearch

3. **Enterprise Features**
   - Single Sign-On (SSO) integration
   - Advanced security compliance
   - Custom branding and themes
   - Multi-language support

### Performance Considerations

#### Current Performance Profile

- **Database**: PostgreSQL with proper indexing, connection pooling
- **Caching**: Redis for session storage, Apollo Client for GraphQL caching
- **Frontend**: Code splitting, lazy loading, optimistic updates
- **Backend**: Django ORM optimization with select_related/prefetch_related

#### Scaling Strategy

1. **Horizontal Scaling**

   - Load balancer with multiple backend instances
   - Database read replicas
   - Redis clustering
   - CDN for static assets

2. **Vertical Scaling**

   - Database performance tuning
   - Connection pooling optimization
   - Memory usage optimization
   - Query optimization

3. **Caching Strategy**
   - Application-level caching with Redis
   - Database query result caching
   - Static asset caching with CDN
   - GraphQL response caching

### Security Considerations

#### Current Security Measures

- Organization-based data isolation
- Input validation with Pydantic/GraphQL
- CORS configuration
- SQL injection prevention via ORM
- XSS prevention via React

#### Security Roadmap

1. **Authentication & Authorization**

   - JWT tokens with refresh mechanism
   - Role-based access control (RBAC)
   - API rate limiting and throttling
   - Session management and timeout

2. **Data Protection**

   - Data encryption at rest
   - TLS/SSL for data in transit
   - Sensitive data masking in logs
   - Regular security audits

3. **Compliance**
   - GDPR compliance features
   - Audit logging for all actions
   - Data retention policies
   - Privacy controls

---

This project provides a solid foundation for a modern project management system with excellent developer experience, performance characteristics, and extensibility for future enhancements.
