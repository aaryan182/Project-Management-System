# Core Models Documentation

## Entity Relationship Diagram (ERD)

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Organization  │    │     Project     │    │      Task       │    │  TaskComment    │
├─────────────────┤    ├─────────────────┤    ├─────────────────┤    ├─────────────────┤
│ id (PK)         │    │ id (PK)         │    │ id (PK)         │    │ id (PK)         │
│ name (UQ)       │◄───┤ organization_id │    │ project_id (FK) │◄───┤ task_id (FK)    │
│ description     │    │ name            │    │ title           │    │ author_id (FK)  │
│ created_at      │    │ description     │    │ description     │    │ content         │
│ updated_at      │    │ status          │    │ status          │    │ created_at      │
│ is_active       │    │ start_date      │    │ priority        │    │ updated_at      │
└─────────────────┘    │ end_date        │    │ assigned_to_id  │    └─────────────────┘
                       │ created_by_id   │    │ created_by_id   │
                       │ created_at      │    │ due_date        │
                       │ updated_at      │    │ completed_at    │
                       └─────────────────┘    │ created_at      │
                                              │ updated_at      │
                                              └─────────────────┘
                                                       │
                                                       │
                                              ┌─────────────────┐
                                              │      User       │
                                              ├─────────────────┤
                                              │ id (PK)         │
                                              │ username        │
                                              │ email           │
                                              │ ...             │
                                              └─────────────────┘
```

## Model Relationships

1. **Organization** (1) → (N) **Project**: One organization can have multiple projects
2. **Project** (1) → (N) **Task**: One project can have multiple tasks
3. **Task** (1) → (N) **TaskComment**: One task can have multiple comments
4. **User** (1) → (N) **Project** (created_by): One user can create multiple projects
5. **User** (1) → (N) **Task** (assigned_to): One user can be assigned to multiple tasks
6. **User** (1) → (N) **Task** (created_by): One user can create multiple tasks
7. **User** (1) → (N) **TaskComment** (author): One user can write multiple comments

## Constraints

### Unique Constraints

- **Organization.name**: Organization names must be unique globally
- **Project.organization + Project.name**: Project names must be unique within an organization

### Foreign Key Constraints

- **Project.organization**: CASCADE delete (if organization is deleted, all its projects are deleted)
- **Task.project**: CASCADE delete (if project is deleted, all its tasks are deleted)
- **TaskComment.task**: CASCADE delete (if task is deleted, all its comments are deleted)
- **Project.created_by**: SET_NULL (if user is deleted, created_by becomes null)
- **Task.assigned_to**: SET_NULL (if user is deleted, assigned_to becomes null)
- **Task.created_by**: SET_NULL (if user is deleted, created_by becomes null)
- **TaskComment.author**: CASCADE delete (if user is deleted, all their comments are deleted)

## Database Indexes and Rationale

### Project Indexes

1. **`projects_org_status_idx`** (`organization`, `status`)

   - **Rationale**: Frequently used for filtering projects by organization and status
   - **Use Cases**: Dashboard views showing active/completed projects per organization
   - **Performance**: Optimizes queries like `Project.objects.filter(organization=org, status='ACTIVE')`

2. **`projects_status_created_idx`** (`status`, `created_at`)

   - **Rationale**: Common pattern for listing projects by status with chronological ordering
   - **Use Cases**: Project lists filtered by status, sorted by creation date
   - **Performance**: Optimizes queries like `Project.objects.filter(status='ACTIVE').order_by('-created_at')`

3. **`projects_creator_created_idx`** (`created_by`, `created_at`)
   - **Rationale**: User dashboard showing projects they created
   - **Use Cases**: User profile pages, project creation history
   - **Performance**: Optimizes queries like `Project.objects.filter(created_by=user).order_by('-created_at')`

### Task Indexes

1. **`tasks_project_status_idx`** (`project`, `status`)

   - **Rationale**: Most common query pattern - tasks within a project filtered by status
   - **Use Cases**: Project detail pages, task boards, status-based filtering
   - **Performance**: Optimizes queries like `Task.objects.filter(project=project, status='TODO')`

2. **`tasks_status_priority_idx`** (`status`, `priority`)

   - **Rationale**: Task prioritization and status-based sorting
   - **Use Cases**: Task lists sorted by priority within status, priority-based dashboards
   - **Performance**: Optimizes queries like `Task.objects.filter(status='TODO').order_by('priority')`

3. **`tasks_assigned_status_idx`** (`assigned_to`, `status`)

   - **Rationale**: User dashboard showing their assigned tasks by status
   - **Use Cases**: Personal task lists, user productivity tracking
   - **Performance**: Optimizes queries like `Task.objects.filter(assigned_to=user, status='IN_PROGRESS')`

4. **`tasks_due_status_idx`** (`due_date`, `status`)

   - **Rationale**: Deadline tracking and overdue task identification
   - **Use Cases**: Due date alerts, overdue task reports, calendar views
   - **Performance**: Optimizes queries like `Task.objects.filter(due_date__lt=now, status__in=['TODO', 'IN_PROGRESS'])`

5. **`tasks_creator_created_idx`** (`created_by`, `created_at`)
   - **Rationale**: Task creation history and user activity tracking
   - **Use Cases**: User activity logs, task creation reports
   - **Performance**: Optimizes queries like `Task.objects.filter(created_by=user).order_by('-created_at')`

### TaskComment Indexes

1. **`task_comments_task_created_idx`** (`task`, `created_at`)

   - **Rationale**: Chronological ordering of comments within a task
   - **Use Cases**: Comment threads, task discussion history
   - **Performance**: Optimizes queries like `TaskComment.objects.filter(task=task).order_by('created_at')`

2. **`task_comments_author_created_idx`** (`author`, `created_at`)
   - **Rationale**: User comment history and activity tracking
   - **Use Cases**: User activity feeds, comment history
   - **Performance**: Optimizes queries like `TaskComment.objects.filter(author=user).order_by('-created_at')`

## Status Enums

### Project Status

- **ACTIVE**: Project is currently being worked on
- **COMPLETED**: Project has been finished successfully
- **ON_HOLD**: Project is temporarily paused

### Task Status

- **TODO**: Task has been created but not started
- **IN_PROGRESS**: Task is currently being worked on
- **DONE**: Task has been completed

## Model Features

### Automatic Timestamps

- All models include `created_at` and `updated_at` fields
- `created_at` is set automatically on creation
- `updated_at` is updated automatically on every save

### Smart Task Completion

- `Task.completed_at` is automatically set when status changes to 'DONE'
- `Task.completed_at` is cleared when status changes from 'DONE' to other statuses

### Validation

- Organization and Project names require minimum 2 characters
- Task titles require minimum 2 characters
- TaskComment content requires minimum 1 character
- Project names must be unique within an organization

### Soft Deletion Support

- Organization has `is_active` field for soft deletion capability
- Can be extended to other models if needed

## Migration Information

**Migration File**: `0001_initial_models.py`
**Description**: Initial models for Organization, Project, Task, and TaskComment with all constraints and indexes

To apply the migration:

```bash
cd backend
python manage.py migrate core
```

## Usage Examples

### Creating an Organization

```python
org = Organization.objects.create(
    name="Acme Corp",
    description="A leading technology company"
)
```

### Creating a Project

```python
project = Project.objects.create(
    organization=org,
    name="Website Redesign",
    description="Redesign the company website",
    status=Project.Status.ACTIVE,
    created_by=user
)
```

### Creating a Task

```python
task = Task.objects.create(
    project=project,
    title="Design Homepage",
    description="Create new homepage design",
    status=Task.Status.TODO,
    priority=1,  # High
    assigned_to=user,
    created_by=user
)
```

### Adding a Comment

```python
comment = TaskComment.objects.create(
    task=task,
    author=user,
    content="Starting work on this task"
)
```
