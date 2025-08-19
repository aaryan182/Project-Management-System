import { gql } from "@apollo/client";

// Organization queries
export const GET_ORGANIZATION = gql`
  query GetOrganization($id: ID!) {
    organization(id: $id) {
      id
      name
      slug
      description
      createdAt
      updatedAt
    }
  }
`;

// Project queries
export const GET_PROJECTS = gql`
  query GetProjects($first: Int, $after: String, $status: ProjectStatusEnum) {
    projects(first: $first, after: $after, status: $status) {
      edges {
        node {
          id
          name
          description
          status
          startDate
          endDate
          createdAt
          updatedAt
          organization {
            id
            name
            slug
          }
          createdBy {
            id
            username
            email
          }
          statistics {
            taskCount
            completedTasks
            completionRate
          }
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
`;

export const GET_PROJECT = gql`
  query GetProject($id: ID!) {
    project(id: $id) {
      id
      name
      description
      status
      startDate
      endDate
      createdAt
      updatedAt
      organization {
        id
        name
        slug
      }
      createdBy {
        id
        username
        email
      }
      statistics {
        taskCount
        completedTasks
        completionRate
      }
    }
  }
`;

// Task queries
export const GET_TASKS = gql`
  query GetTasks(
    $first: Int
    $after: String
    $projectId: ID
    $status: String
    $assigneeId: ID
  ) {
    tasks(
      first: $first
      after: $after
      projectId: $projectId
      status: $status
      assigneeId: $assigneeId
    ) {
      edges {
        node {
          id
          title
          description
          status
          priority
          dueDate
          createdAt
          updatedAt
          project {
            id
            name
            organization {
              id
              slug
            }
          }
          assignee {
            id
            username
            email
          }
          creator {
            id
            username
            email
          }
        }
        cursor
      }
      pageInfo {
        hasNextPage
        hasPreviousPage
        startCursor
        endCursor
      }
      totalCount
    }
  }
`;

export const GET_TASK = gql`
  query GetTask($id: ID!) {
    task(id: $id) {
      id
      title
      description
      status
      priority
      dueDate
      createdAt
      updatedAt
      project {
        id
        name
        organization {
          id
          name
          slug
        }
      }
      assignee {
        id
        username
        email
      }
      creator {
        id
        username
        email
      }
    }
  }
`;

// Task comment queries
export const GET_TASK_COMMENTS = gql`
  query GetTaskComments($taskId: ID!, $first: Int, $after: String) {
    taskComments(taskId: $taskId, first: $first, after: $after) {
      edges {
        node {
          id
          content
          createdAt
          updatedAt
          author {
            id
            username
            email
          }
          task {
            id
            title
          }
        }
        cursor
      }
      pageInfo {
        hasNextPage
        hasPreviousPage
        startCursor
        endCursor
      }
      totalCount
    }
  }
`;
