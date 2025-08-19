import { gql } from "@apollo/client";

// Project mutations
export const CREATE_PROJECT = gql`
  mutation CreateProject($input: ProjectInput!) {
    createProject(input: $input) {
      project {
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
      errors {
        code
        message
        field
      }
    }
  }
`;

export const UPDATE_PROJECT = gql`
  mutation UpdateProject($id: ID!, $input: ProjectInput!) {
    updateProject(id: $id, input: $input) {
      project {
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
      errors {
        code
        message
        field
      }
    }
  }
`;

export const DELETE_PROJECT = gql`
  mutation DeleteProject($id: ID!) {
    deleteProject(id: $id) {
      success
      errors {
        field
        message
      }
    }
  }
`;

// Task mutations
export const CREATE_TASK = gql`
  mutation CreateTask($input: TaskInput!) {
    createTask(input: $input) {
      task {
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
      errors {
        code
        message
        field
      }
    }
  }
`;

export const UPDATE_TASK = gql`
  mutation UpdateTask($id: ID!, $input: TaskInput!) {
    updateTask(id: $id, input: $input) {
      task {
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
      errors {
        code
        message
        field
      }
    }
  }
`;

export const DELETE_TASK = gql`
  mutation DeleteTask($id: ID!) {
    deleteTask(id: $id) {
      success
      errors {
        field
        message
      }
    }
  }
`;

// Task comment mutations
export const ADD_TASK_COMMENT = gql`
  mutation AddTaskComment($input: TaskCommentInput!) {
    addTaskComment(input: $input) {
      comment {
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
      errors {
        code
        message
        field
      }
    }
  }
`;

export const UPDATE_TASK_COMMENT = gql`
  mutation UpdateTaskComment($id: ID!, $content: String!) {
    updateTaskComment(id: $id, content: $content) {
      success
      errors {
        field
        message
      }
      comment {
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
    }
  }
`;

export const DELETE_TASK_COMMENT = gql`
  mutation DeleteTaskComment($id: ID!) {
    deleteTaskComment(id: $id) {
      success
      errors {
        field
        message
      }
    }
  }
`;
