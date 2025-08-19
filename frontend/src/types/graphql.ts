// GraphQL Types for Project Management System

export interface Organization {
  id: string;
  name: string;
  slug: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  status: ProjectStatus;
  startDate?: string;
  endDate?: string;
  createdAt: string;
  updatedAt: string;
  organization: Organization;
  createdBy?: User;
  statistics?: ProjectStatistics;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string;
  createdAt: string;
  updatedAt: string;
  project: Project;
  assignee?: User;
  creator?: User;
  comments?: TaskComment[];
}

export interface TaskComment {
  id: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  task: Task;
  author?: User;
}

export interface User {
  id: string;
  username: string;
  email: string;
  firstName?: string;
  lastName?: string;
}

export interface ProjectStatistics {
  taskCount: number;
  completedTasks: number;
  completionRate: number;
}

// Enums
export enum ProjectStatus {
  ACTIVE = "ACTIVE",
  COMPLETED = "COMPLETED",
  ON_HOLD = "ON_HOLD",
}

export enum TaskStatus {
  TODO = "TODO",
  IN_PROGRESS = "IN_PROGRESS",
  DONE = "DONE",
}

export enum TaskPriority {
  HIGH = "HIGH",
  MEDIUM = "MEDIUM",
  LOW = "LOW",
}

// Connection types for pagination
export interface PageInfo {
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  startCursor?: string;
  endCursor?: string;
}

export interface ProjectEdge {
  node: Project;
  cursor: string;
}

export interface ProjectConnection {
  edges: ProjectEdge[];
  pageInfo: PageInfo;
  totalCount: number;
}

export interface TaskEdge {
  node: Task;
  cursor: string;
}

export interface TaskConnection {
  edges: TaskEdge[];
  pageInfo: PageInfo;
  totalCount: number;
}

export interface TaskCommentEdge {
  node: TaskComment;
  cursor: string;
}

export interface TaskCommentConnection {
  edges: TaskCommentEdge[];
  pageInfo: PageInfo;
  totalCount: number;
}

// Input types for mutations
export interface CreateProjectInput {
  name: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  organizationId: string;
}

export interface UpdateProjectInput {
  id: string;
  name?: string;
  description?: string;
  status?: ProjectStatus;
  startDate?: string;
  endDate?: string;
}

export interface TaskInput {
  project_id?: string;
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assigned_to_id?: string;
  due_date?: string;
}

export interface TaskCommentInput {
  task_id: string;
  content: string;
}

// Error types
export interface GraphQLError {
  message: string;
  extensions?: {
    code?: string;
    [key: string]: any;
  };
  locations?: Array<{
    line: number;
    column: number;
  }>;
  path?: Array<string | number>;
}
