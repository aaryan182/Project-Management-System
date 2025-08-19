# GraphQL API Documentation

## Overview

This document describes the GraphQL API for the project management system. The API provides complete CRUD operations for Organizations, Projects, Tasks, and TaskComments with comprehensive validation and error handling.

## Features

- **Complete GraphQL schema** for Organization, Project, Task, and TaskComment models
- **Cursor-based pagination** using Relay connections
- **Status filtering** for projects and tasks
- **Input validation** with user-friendly error messages
- **Error codes** for different types of errors (VALIDATION_ERROR, NOT_FOUND, etc.)
- **Optimized queries** with select_related for performance

## GraphQL Types

### Core Types

#### OrganizationType

```graphql
type OrganizationType {
  id: ID!
  name: String!
  description: String!
  createdAt: DateTime!
  updatedAt: DateTime!
  isActive: Boolean!
}
```

#### ProjectType

```graphql
type ProjectType {
  id: ID!
  organization: OrganizationType!
  name: String!
  description: String!
  status: ProjectStatusEnum!
  startDate: Date
  endDate: Date
  createdBy: UserType
  createdAt: DateTime!
  updatedAt: DateTime!
}
```

#### TaskType

```graphql
type TaskType {
  id: ID!
  project: ProjectType!
  title: String!
  description: String!
  status: TaskStatusEnum!
  priority: TaskPriorityEnum!
  assignedTo: UserType
  createdBy: UserType
  dueDate: DateTime
  completedAt: DateTime
  createdAt: DateTime!
  updatedAt: DateTime!
}
```

#### TaskCommentType

```graphql
type TaskCommentType {
  id: ID!
  task: TaskType!
  author: UserType!
  content: String!
  createdAt: DateTime!
  updatedAt: DateTime!
}
```

### Enums

#### ProjectStatusEnum

```graphql
enum ProjectStatusEnum {
  ACTIVE
  COMPLETED
  ON_HOLD
}
```

#### TaskStatusEnum

```graphql
enum TaskStatusEnum {
  TODO
  IN_PROGRESS
  DONE
}
```

#### TaskPriorityEnum

```graphql
enum TaskPriorityEnum {
  HIGH # Value: 1
  MEDIUM # Value: 2
  LOW # Value: 3
}
```

### Error Handling

#### GraphQLValidationError

```graphql
type GraphQLValidationError {
  code: ErrorCode!
  message: String!
  field: String
}
```

#### ErrorCode

```graphql
enum ErrorCode {
  VALIDATION_ERROR
  NOT_FOUND
  PERMISSION_DENIED
  INTERNAL_ERROR
}
```

## Queries

### Single Object Queries

#### Get Project

```graphql
query GetProject($id: ID!) {
  project(id: $id) {
    id
    name
    description
    status
    organization {
      id
      name
    }
    createdBy {
      id
      username
    }
  }
}
```

#### Get Task

```graphql
query GetTask($id: ID!) {
  task(id: $id) {
    id
    title
    description
    status
    priority
    project {
      id
      name
    }
    assignedTo {
      id
      username
    }
  }
}
```

### List Queries with Pagination and Filtering

#### List Projects

```graphql
query ListProjects($first: Int, $after: String, $organizationId: ID, $status: ProjectStatusEnum, $createdById: ID) {
  projects(first: $first, after: $after, organizationId: $organizationId, status: $status, createdById: $createdById) {
    edges {
      node {
        id
        name
        description
        status
        organization {
          id
          name
        }
        createdAt
      }
      cursor
    }
    pageInfo {
      hasNextPage
      hasPreviousPage
      startCursor
      endCursor
    }
  }
}
```

#### List Tasks

```graphql
query ListTasks($first: Int, $after: String, $projectId: ID, $status: TaskStatusEnum, $assignedToId: ID, $priority: TaskPriorityEnum) {
  tasks(first: $first, after: $after, projectId: $projectId, status: $status, assignedToId: $assignedToId, priority: $priority) {
    edges {
      node {
        id
        title
        description
        status
        priority
        project {
          id
          name
        }
        assignedTo {
          id
          username
        }
        dueDate
        createdAt
      }
      cursor
    }
    pageInfo {
      hasNextPage
      hasPreviousPage
      startCursor
      endCursor
    }
  }
}
```

## Mutations

### Project Mutations

#### Create Project

```graphql
mutation CreateProject($input: ProjectInput!) {
  createProject(input: $input) {
    project {
      id
      name
      description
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
```

**Input Variables:**

```json
{
  "input": {
    "organizationId": "1",
    "name": "Website Redesign",
    "description": "Complete redesign of company website",
    "status": "ACTIVE",
    "startDate": "2024-01-01",
    "endDate": "2024-06-30"
  }
}
```

#### Update Project

```graphql
mutation UpdateProject($id: ID!, $input: ProjectInput!) {
  updateProject(id: $id, input: $input) {
    project {
      id
      name
      description
      status
    }
    errors {
      code
      message
      field
    }
  }
}
```

### Task Mutations

#### Create Task

```graphql
mutation CreateTask($input: TaskInput!) {
  createTask(input: $input) {
    task {
      id
      title
      description
      status
      priority
      project {
        id
        name
      }
      assignedTo {
        id
        username
      }
    }
    errors {
      code
      message
      field
    }
  }
}
```

**Input Variables:**

```json
{
  "input": {
    "projectId": "1",
    "title": "Design Homepage",
    "description": "Create new homepage design mockups",
    "status": "TODO",
    "priority": "HIGH",
    "assignedToId": "1",
    "dueDate": "2024-02-15T17:00:00Z"
  }
}
```

#### Update Task

```graphql
mutation UpdateTask($id: ID!, $input: TaskInput!) {
  updateTask(id: $id, input: $input) {
    task {
      id
      title
      status
      priority
      completedAt
    }
    errors {
      code
      message
      field
    }
  }
}
```

### Comment Mutations

#### Add Task Comment

```graphql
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

**Input Variables:**

```json
{
  "input": {
    "taskId": "1",
    "content": "Started working on this task. Will have initial mockups ready by tomorrow."
  }
}
```

## Input Types

### ProjectInput

```graphql
input ProjectInput {
  organizationId: ID!
  name: String!
  description: String
  status: ProjectStatusEnum
  startDate: Date
  endDate: Date
}
```

### TaskInput

```graphql
input TaskInput {
  projectId: ID!
  title: String!
  description: String
  status: TaskStatusEnum
  priority: TaskPriorityEnum
  assignedToId: ID
  dueDate: DateTime
}
```

### TaskCommentInput

```graphql
input TaskCommentInput {
  taskId: ID!
  content: String!
}
```

## Validation Rules

### Field Validation

- **Project name**: Required, minimum 2 characters, unique within organization
- **Task title**: Required, minimum 2 characters
- **Comment content**: Required, minimum 1 character
- **Organization ID**: Must exist in database
- **Project ID**: Must exist in database
- **User IDs**: Must exist in database if provided

### Business Logic

- **Task completion**: When task status changes to "DONE", `completedAt` is automatically set
- **Task incompletion**: When task status changes from "DONE" to other statuses, `completedAt` is cleared
- **Authentication**: Comments require authenticated user
- **Unique constraints**: Project names must be unique within an organization

## Error Handling

### Validation Errors

```json
{
  "errors": [
    {
      "code": "VALIDATION_ERROR",
      "message": "name must be at least 2 characters long",
      "field": "name"
    }
  ]
}
```

### Not Found Errors

```json
{
  "errors": [
    {
      "code": "NOT_FOUND",
      "message": "Project not found",
      "field": null
    }
  ]
}
```

### Permission Errors

```json
{
  "errors": [
    {
      "code": "PERMISSION_DENIED",
      "message": "Authentication required to add comments",
      "field": null
    }
  ]
}
```

## Usage Examples

### Complete Task Workflow

```graphql
# 1. Create a project
mutation {
  createProject(input: { organizationId: "1", name: "Mobile App", description: "New mobile application", status: ACTIVE }) {
    project {
      id
      name
    }
    errors {
      code
      message
    }
  }
}

# 2. Create a task
mutation {
  createTask(input: { projectId: "1", title: "Setup Authentication", description: "Implement user login and registration", priority: HIGH, assignedToId: "1" }) {
    task {
      id
      title
      status
    }
    errors {
      code
      message
    }
  }
}

# 3. Add a comment
mutation {
  addTaskComment(input: { taskId: "1", content: "Working on OAuth integration" }) {
    comment {
      id
      content
    }
    errors {
      code
      message
    }
  }
}

# 4. Update task status
mutation {
  updateTask(id: "1", input: { projectId: "1", title: "Setup Authentication", status: DONE }) {
    task {
      id
      status
      completedAt
    }
    errors {
      code
      message
    }
  }
}
```

### Filtering and Pagination

```graphql
# Get active projects for organization with pagination
query {
  projects(first: 10, organizationId: "1", status: ACTIVE) {
    edges {
      node {
        id
        name
        status
        createdAt
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}

# Get high priority tasks assigned to user
query {
  tasks(first: 5, assignedToId: "1", priority: HIGH, status: TODO) {
    edges {
      node {
        id
        title
        priority
        dueDate
      }
    }
  }
}
```

## Performance Considerations

- **Optimized queries**: All list queries use `select_related()` to minimize database hits
- **Cursor pagination**: Uses efficient cursor-based pagination instead of offset pagination
- **Database indexes**: Leverages existing database indexes for filtering
- **Field selection**: GraphQL allows clients to request only needed fields

## Testing the API

Use GraphiQL (available at `/graphql/` in development) to test queries and mutations. The interface provides:

- Auto-completion for queries and mutations
- Interactive schema documentation
- Query validation
- Result formatting

Example health check:

```graphql
query {
  health
}
```

Expected response:

```json
{
  "data": {
    "health": "healthy"
  }
}
```
