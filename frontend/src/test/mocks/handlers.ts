import { graphql, HttpResponse } from 'msw'

// Mock data generators
const mockOrganization = {
  id: '1',
  name: 'Test Organization',
  slug: 'test-org',
  description: 'A test organization for E2E testing'
}

const mockUser = {
  id: '1',
  username: 'testuser',
  email: 'test@example.com',
  firstName: 'Test',
  lastName: 'User'
}

const mockProject = {
  id: '1',
  name: 'Test Project',
  description: 'A test project for E2E testing',
  status: 'ACTIVE',
  startDate: '2024-01-01',
  endDate: '2024-12-31',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  organization: mockOrganization,
  createdBy: mockUser,
  statistics: {
    taskCount: 5,
    completedTasks: 2,
    completionRate: 40.0
  }
}

const mockTask = {
  id: '1',
  title: 'Test Task',
  description: 'A test task for E2E testing',
  status: 'TODO',
  priority: 1,
  dueDate: '2024-12-31T23:59:59Z',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  project: {
    id: '1',
    name: 'Test Project',
    organization: {
      id: '1',
      slug: 'test-org'
    }
  },
  assignedTo: mockUser,
  createdBy: mockUser
}

const mockComment = {
  id: '1',
  content: 'This is a test comment',
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  author: mockUser,
  task: {
    id: '1',
    title: 'Test Task'
  }
}

// GraphQL handlers
export const handlers = [
  // Health check query
  graphql.query('Health', () => {
    return HttpResponse.json({
      data: {
        health: 'healthy'
      }
    })
  }),

  // Projects queries
  graphql.query('GetProjects', ({ variables }) => {
    const { first = 10, status } = variables as any
    
    let projects = [mockProject]
    
    // Apply status filter if provided
    if (status && mockProject.status !== status) {
      projects = []
    }
    
    return HttpResponse.json({
      data: {
        projects: {
          edges: projects.map((project, index) => ({
            node: project,
            cursor: `cursor-${index}`
          })),
          pageInfo: {
            hasNextPage: false,
            hasPreviousPage: false,
            startCursor: 'cursor-0',
            endCursor: `cursor-${projects.length - 1}`
          }
        }
      }
    })
  }),

  graphql.query('GetProject', ({ variables }) => {
    const { id } = variables as any
    
    if (id === mockProject.id) {
      return HttpResponse.json({
        data: {
          project: mockProject
        }
      })
    }
    
    return HttpResponse.json({
      data: {
        project: null
      }
    })
  }),

  // Tasks queries
  graphql.query('GetTasks', ({ variables }) => {
    const { first = 10, projectId, status, assigneeId } = variables as any
    
    let tasks = [mockTask]
    
    // Apply filters
    if (projectId && mockTask.project.id !== projectId) {
      tasks = []
    }
    if (status && mockTask.status !== status) {
      tasks = []
    }
    if (assigneeId && mockTask.assignedTo?.id !== assigneeId) {
      tasks = []
    }
    
    return HttpResponse.json({
      data: {
        tasks: {
          edges: tasks.map((task, index) => ({
            node: task,
            cursor: `cursor-${index}`
          })),
          pageInfo: {
            hasNextPage: false,
            hasPreviousPage: false,
            startCursor: 'cursor-0',
            endCursor: `cursor-${tasks.length - 1}`
          },
          totalCount: tasks.length
        }
      }
    })
  }),

  graphql.query('GetTask', ({ variables }) => {
    const { id } = variables as any
    
    if (id === mockTask.id) {
      return HttpResponse.json({
        data: {
          task: mockTask
        }
      })
    }
    
    return HttpResponse.json({
      data: {
        task: null
      }
    })
  }),

  // Task comments queries
  graphql.query('GetTaskComments', ({ variables }) => {
    const { taskId, first = 10 } = variables as any
    
    let comments = []
    if (taskId === mockTask.id) {
      comments = [mockComment]
    }
    
    return HttpResponse.json({
      data: {
        taskComments: {
          edges: comments.map((comment, index) => ({
            node: comment,
            cursor: `cursor-${index}`
          })),
          pageInfo: {
            hasNextPage: false,
            hasPreviousPage: false,
            startCursor: 'cursor-0',
            endCursor: `cursor-${comments.length - 1}`
          },
          totalCount: comments.length
        }
      }
    })
  }),

  // Project mutations
  graphql.mutation('CreateProject', ({ variables }) => {
    const { input } = variables as any
    
    // Simulate validation error for empty name
    if (!input.name || input.name.trim() === '') {
      return HttpResponse.json({
        data: {
          createProject: {
            project: null,
            errors: [{
              code: 'VALIDATION_ERROR',
              message: 'name is required',
              field: 'name'
            }]
          }
        }
      })
    }
    
    // Simulate unauthorized error for missing organization
    if (!input.organizationId) {
      return HttpResponse.json({
        data: {
          createProject: {
            project: null,
            errors: [{
              code: 'UNAUTHORIZED',
              message: 'Organization context required',
              field: null
            }]
          }
        }
      })
    }
    
    // Success case
    const newProject = {
      ...mockProject,
      id: '2',
      name: input.name,
      description: input.description || '',
      status: input.status || 'ACTIVE',
      startDate: input.startDate || null,
      endDate: input.endDate || null,
      statistics: {
        taskCount: 0,
        completedTasks: 0,
        completionRate: 0.0
      }
    }
    
    return HttpResponse.json({
      data: {
        createProject: {
          project: newProject,
          errors: []
        }
      }
    })
  }),

  graphql.mutation('UpdateProject', ({ variables }) => {
    const { id, input } = variables as any
    
    if (id !== mockProject.id) {
      return HttpResponse.json({
        data: {
          updateProject: {
            project: null,
            errors: [{
              code: 'NOT_FOUND',
              message: 'Project not found',
              field: null
            }]
          }
        }
      })
    }
    
    // Simulate validation error for empty name
    if (!input.name || input.name.trim() === '') {
      return HttpResponse.json({
        data: {
          updateProject: {
            project: null,
            errors: [{
              code: 'VALIDATION_ERROR',
              message: 'name is required',
              field: 'name'
            }]
          }
        }
      })
    }
    
    // Success case
    const updatedProject = {
      ...mockProject,
      name: input.name,
      description: input.description || mockProject.description,
      status: input.status || mockProject.status,
      startDate: input.startDate || mockProject.startDate,
      endDate: input.endDate || mockProject.endDate,
      updatedAt: new Date().toISOString()
    }
    
    return HttpResponse.json({
      data: {
        updateProject: {
          project: updatedProject,
          errors: []
        }
      }
    })
  }),

  // Task mutations
  graphql.mutation('CreateTask', ({ variables }) => {
    const { input } = variables as any
    
    // Simulate validation error for empty title
    if (!input.title || input.title.trim() === '') {
      return HttpResponse.json({
        data: {
          createTask: {
            task: null,
            errors: [{
              code: 'VALIDATION_ERROR',
              message: 'title is required',
              field: 'title'
            }]
          }
        }
      })
    }
    
    // Simulate project not found error
    if (!input.projectId || input.projectId !== mockProject.id) {
      return HttpResponse.json({
        data: {
          createTask: {
            task: null,
            errors: [{
              code: 'FORBIDDEN',
              message: 'Project not found or not accessible',
              field: 'projectId'
            }]
          }
        }
      })
    }
    
    // Success case
    const newTask = {
      ...mockTask,
      id: '2',
      title: input.title,
      description: input.description || '',
      status: input.status || 'TODO',
      priority: input.priority || 3,
      dueDate: input.dueDate || null,
      assignedTo: input.assignedToId ? mockUser : null
    }
    
    return HttpResponse.json({
      data: {
        createTask: {
          task: newTask,
          errors: []
        }
      }
    })
  }),

  graphql.mutation('UpdateTask', ({ variables }) => {
    const { id, input } = variables as any
    
    if (id !== mockTask.id) {
      return HttpResponse.json({
        data: {
          updateTask: {
            task: null,
            errors: [{
              code: 'NOT_FOUND',
              message: 'Task not found',
              field: null
            }]
          }
        }
      })
    }
    
    // Simulate validation error for empty title
    if (!input.title || input.title.trim() === '') {
      return HttpResponse.json({
        data: {
          updateTask: {
            task: null,
            errors: [{
              code: 'VALIDATION_ERROR',
              message: 'title is required',
              field: 'title'
            }]
          }
        }
      })
    }
    
    // Success case - simulate status update
    const updatedTask = {
      ...mockTask,
      title: input.title,
      description: input.description || mockTask.description,
      status: input.status || mockTask.status,
      priority: input.priority || mockTask.priority,
      dueDate: input.dueDate || mockTask.dueDate,
      assignedTo: input.assignedToId ? mockUser : mockTask.assignedTo,
      updatedAt: new Date().toISOString()
    }
    
    return HttpResponse.json({
      data: {
        updateTask: {
          task: updatedTask,
          errors: []
        }
      }
    })
  }),

  // Task comment mutations
  graphql.mutation('AddTaskComment', ({ variables }) => {
    const { input } = variables as any
    
    // Simulate validation error for empty content
    if (!input.content || input.content.trim() === '') {
      return HttpResponse.json({
        data: {
          addTaskComment: {
            comment: null,
            errors: [{
              code: 'VALIDATION_ERROR',
              message: 'content is required',
              field: 'content'
            }]
          }
        }
      })
    }
    
    // Simulate task not found error
    if (!input.taskId || input.taskId !== mockTask.id) {
      return HttpResponse.json({
        data: {
          addTaskComment: {
            comment: null,
            errors: [{
              code: 'FORBIDDEN',
              message: 'Task not found or not accessible',
              field: 'taskId'
            }]
          }
        }
      })
    }
    
    // Success case
    const newComment = {
      ...mockComment,
      id: '2',
      content: input.content,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
    
    return HttpResponse.json({
      data: {
        addTaskComment: {
          comment: newComment,
          errors: []
        }
      }
    })
  })
]

// Error simulation handlers for testing failure scenarios
export const errorHandlers = [
  // Network error simulation
  graphql.query('GetProjects', () => {
    return HttpResponse.error()
  }),
  
  // Server error simulation
  graphql.mutation('CreateProject', () => {
    return HttpResponse.json({
      data: {
        createProject: {
          project: null,
          errors: [{
            code: 'INTERNAL_ERROR',
            message: 'Internal server error',
            field: null
          }]
        }
      }
    })
  }),
  
  // Unauthorized error simulation
  graphql.query('GetTasks', () => {
    return HttpResponse.json({
      errors: [{
        message: 'X-Org-Slug header is required',
        extensions: {
          code: 'UNAUTHORIZED'
        }
      }]
    })
  })
]
