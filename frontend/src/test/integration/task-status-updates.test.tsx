/**
 * Task Status Updates Integration Tests
 * 
 * Tests the complete user interaction flow for task status updates including:
 * - Inline status updates from task cards
 * - Optimistic UI updates with immediate feedback
 * - Error handling and rollback scenarios
 * - Board view column updates
 * - Project statistics updates
 * - Success and failure scenarios with MSW mocking
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { server } from '../mocks/server'
import { renderWithProviders, createTestApolloClient } from '../utils/apollo-test-utils'
import { ProjectDetail } from '../../pages/ProjectDetail'
import { graphql, HttpResponse } from 'msw'
import { BrowserRouter } from 'react-router-dom'

// Mock the useParams hook to return a project ID
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useParams: () => ({ projectId: '1' }),
  }
})

describe('Task Status Updates Integration Tests', () => {
  let user: ReturnType<typeof userEvent.setup>

  beforeEach(() => {
    user = userEvent.setup()
  })

  afterEach(() => {
    server.resetHandlers()
  })

  describe('Optimistic Status Updates', () => {
    it('should immediately update task status in UI before server response', async () => {
      // Add delay to mutation to test optimistic updates
      server.use(
        graphql.mutation('UpdateTask', async ({ variables }) => {
          await new Promise(resolve => setTimeout(resolve, 500))
          const { id, input } = variables as any
          
          return HttpResponse.json({
            data: {
              updateTask: {
                task: {
                  id,
                  title: input.title,
                  description: input.description || '',
                  status: input.status,
                  priority: input.priority || 3,
                  dueDate: input.dueDate,
                  createdAt: '2024-01-01T00:00:00Z',
                  updatedAt: new Date().toISOString(),
                  project: {
                    id: '1',
                    name: 'Test Project',
                    organization: {
                      id: '1',
                      slug: 'test-org'
                    }
                  },
                  assignedTo: {
                    id: '1',
                    username: 'testuser',
                    email: 'test@example.com'
                  },
                  createdBy: {
                    id: '1',
                    username: 'testuser',
                    email: 'test@example.com'
                  }
                },
                errors: []
              }
            }
          })
        })
      )

      renderWithProviders(<ProjectDetail />)

      // Wait for project and tasks to load
      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      // Find the task card
      const taskCard = screen.getByTestId('task-card-1')
      expect(within(taskCard).getByText('TODO')).toBeInTheDocument()

      // Click the "In Progress" status button
      const inProgressButton = within(taskCard).getByRole('button', { name: /mark in progress/i })
      await user.click(inProgressButton)

      // Should immediately show "IN_PROGRESS" status (optimistic update)
      expect(within(taskCard).getByText('IN_PROGRESS')).toBeInTheDocument()
      expect(within(taskCard).queryByText('TODO')).not.toBeInTheDocument()

      // Should show loading indicator during mutation
      expect(within(taskCard).getByTestId('status-updating')).toBeInTheDocument()

      // Wait for server response
      await waitFor(() => {
        expect(within(taskCard).queryByTestId('status-updating')).not.toBeInTheDocument()
      }, { timeout: 1000 })

      // Status should still be IN_PROGRESS after server confirmation
      expect(within(taskCard).getByText('IN_PROGRESS')).toBeInTheDocument()
    })

    it('should update task in board view columns immediately', async () => {
      renderWithProviders(<ProjectDetail />)

      // Wait for project and tasks to load
      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      // Switch to board view
      const boardViewButton = screen.getByRole('button', { name: /board view/i })
      await user.click(boardViewButton)

      // Should show board columns
      await waitFor(() => {
        expect(screen.getByTestId('board-column-TODO')).toBeInTheDocument()
        expect(screen.getByTestId('board-column-IN_PROGRESS')).toBeInTheDocument()
        expect(screen.getByTestId('board-column-DONE')).toBeInTheDocument()
      })

      // Task should be in TODO column initially
      const todoColumn = screen.getByTestId('board-column-TODO')
      expect(within(todoColumn).getByText('Test Task')).toBeInTheDocument()

      // Click status update button on task
      const taskCard = within(todoColumn).getByTestId('task-card-1')
      const doneButton = within(taskCard).getByRole('button', { name: /mark done/i })
      await user.click(doneButton)

      // Task should immediately move to DONE column (optimistic update)
      const doneColumn = screen.getByTestId('board-column-DONE')
      await waitFor(() => {
        expect(within(doneColumn).getByText('Test Task')).toBeInTheDocument()
      })

      // Should no longer be in TODO column
      expect(within(todoColumn).queryByText('Test Task')).not.toBeInTheDocument()
    })

    it('should update project statistics immediately when task status changes', async () => {
      renderWithProviders(<ProjectDetail />)

      // Wait for project to load
      await waitFor(() => {
        expect(screen.getByText('Test Project')).toBeInTheDocument()
      })

      // Check initial statistics (from mock data: 5 tasks, 2 completed, 40%)
      expect(screen.getByText('5 tasks')).toBeInTheDocument()
      expect(screen.getByText('2 completed')).toBeInTheDocument()
      expect(screen.getByText('40%')).toBeInTheDocument()

      // Find and update task status to DONE
      const taskCard = screen.getByTestId('task-card-1')
      const doneButton = within(taskCard).getByRole('button', { name: /mark done/i })
      await user.click(doneButton)

      // Statistics should update immediately (optimistic)
      // 5 tasks, 3 completed (2 + 1), 60% completion
      await waitFor(() => {
        expect(screen.getByText('3 completed')).toBeInTheDocument()
        expect(screen.getByText('60%')).toBeInTheDocument()
      })

      // Task count should remain the same
      expect(screen.getByText('5 tasks')).toBeInTheDocument()
    })
  })

  describe('Status Update Success Scenarios', () => {
    it('should successfully update task from TODO to IN_PROGRESS', async () => {
      renderWithProviders(<ProjectDetail />)

      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      const taskCard = screen.getByTestId('task-card-1')
      const inProgressButton = within(taskCard).getByRole('button', { name: /mark in progress/i })
      
      await user.click(inProgressButton)

      // Should show success feedback
      await waitFor(() => {
        expect(screen.getByText(/task status updated/i)).toBeInTheDocument()
      })

      // Status should be updated
      expect(within(taskCard).getByText('IN_PROGRESS')).toBeInTheDocument()
    })

    it('should successfully update task from IN_PROGRESS to DONE', async () => {
      // Override mock to return task in IN_PROGRESS status
      server.use(
        graphql.query('GetTasks', () => {
          return HttpResponse.json({
            data: {
              tasks: {
                edges: [{
                  node: {
                    id: '1',
                    title: 'Test Task',
                    description: 'A test task for E2E testing',
                    status: 'IN_PROGRESS',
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
                    assignedTo: {
                      id: '1',
                      username: 'testuser',
                      email: 'test@example.com'
                    },
                    createdBy: {
                      id: '1',
                      username: 'testuser',
                      email: 'test@example.com'
                    }
                  },
                  cursor: 'cursor-0'
                }],
                pageInfo: {
                  hasNextPage: false,
                  hasPreviousPage: false,
                  startCursor: 'cursor-0',
                  endCursor: 'cursor-0'
                },
                totalCount: 1
              }
            }
          })
        })
      )

      renderWithProviders(<ProjectDetail />)

      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      const taskCard = screen.getByTestId('task-card-1')
      expect(within(taskCard).getByText('IN_PROGRESS')).toBeInTheDocument()

      const doneButton = within(taskCard).getByRole('button', { name: /mark done/i })
      await user.click(doneButton)

      // Should show completion feedback
      await waitFor(() => {
        expect(screen.getByText(/task completed/i)).toBeInTheDocument()
      })

      // Status should be updated
      expect(within(taskCard).getByText('DONE')).toBeInTheDocument()
    })

    it('should allow reverting task status from DONE back to IN_PROGRESS', async () => {
      // Override mock to return completed task
      server.use(
        graphql.query('GetTasks', () => {
          return HttpResponse.json({
            data: {
              tasks: {
                edges: [{
                  node: {
                    id: '1',
                    title: 'Test Task',
                    description: 'A test task for E2E testing',
                    status: 'DONE',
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
                    assignedTo: {
                      id: '1',
                      username: 'testuser',
                      email: 'test@example.com'
                    },
                    createdBy: {
                      id: '1',
                      username: 'testuser',
                      email: 'test@example.com'
                    }
                  },
                  cursor: 'cursor-0'
                }],
                pageInfo: {
                  hasNextPage: false,
                  hasPreviousPage: false,
                  startCursor: 'cursor-0',
                  endCursor: 'cursor-0'
                },
                totalCount: 1
              }
            }
          })
        })
      )

      renderWithProviders(<ProjectDetail />)

      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      const taskCard = screen.getByTestId('task-card-1')
      expect(within(taskCard).getByText('DONE')).toBeInTheDocument()

      const inProgressButton = within(taskCard).getByRole('button', { name: /mark in progress/i })
      await user.click(inProgressButton)

      // Should show revert feedback
      await waitFor(() => {
        expect(screen.getByText(/task status updated/i)).toBeInTheDocument()
      })

      // Status should be reverted
      expect(within(taskCard).getByText('IN_PROGRESS')).toBeInTheDocument()
    })
  })

  describe('Status Update Failure Scenarios', () => {
    it('should rollback optimistic update on server error', async () => {
      // Mock server error
      server.use(
        graphql.mutation('UpdateTask', () => {
          return HttpResponse.json({
            data: {
              updateTask: {
                task: null,
                errors: [{
                  code: 'INTERNAL_ERROR',
                  message: 'Failed to update task',
                  field: null
                }]
              }
            }
          })
        })
      )

      renderWithProviders(<ProjectDetail />)

      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      const taskCard = screen.getByTestId('task-card-1')
      expect(within(taskCard).getByText('TODO')).toBeInTheDocument()

      const inProgressButton = within(taskCard).getByRole('button', { name: /mark in progress/i })
      await user.click(inProgressButton)

      // Should initially show optimistic update
      expect(within(taskCard).getByText('IN_PROGRESS')).toBeInTheDocument()

      // Wait for server error and rollback
      await waitFor(() => {
        expect(within(taskCard).getByText('TODO')).toBeInTheDocument()
      })

      // Should show error message
      expect(screen.getByText(/failed to update task/i)).toBeInTheDocument()
      
      // Should no longer show IN_PROGRESS
      expect(within(taskCard).queryByText('IN_PROGRESS')).not.toBeInTheDocument()
    })

    it('should handle network errors during status update', async () => {
      // Mock network error
      server.use(
        graphql.mutation('UpdateTask', () => {
          return HttpResponse.error()
        })
      )

      renderWithProviders(<ProjectDetail />)

      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      const taskCard = screen.getByTestId('task-card-1')
      const doneButton = within(taskCard).getByRole('button', { name: /mark done/i })
      
      await user.click(doneButton)

      // Should show optimistic update first
      expect(within(taskCard).getByText('DONE')).toBeInTheDocument()

      // Wait for network error and rollback
      await waitFor(() => {
        expect(within(taskCard).getByText('TODO')).toBeInTheDocument()
      })

      // Should show network error message
      expect(screen.getByText(/network error/i)).toBeInTheDocument()
      
      // Should offer retry option
      expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument()
    })

    it('should handle task not found errors', async () => {
      // Mock task not found error
      server.use(
        graphql.mutation('UpdateTask', () => {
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
        })
      )

      renderWithProviders(<ProjectDetail />)

      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      const taskCard = screen.getByTestId('task-card-1')
      const doneButton = within(taskCard).getByRole('button', { name: /mark done/i })
      
      await user.click(doneButton)

      // Wait for error
      await waitFor(() => {
        expect(screen.getByText(/task not found/i)).toBeInTheDocument()
      })

      // Should rollback to original status
      expect(within(taskCard).getByText('TODO')).toBeInTheDocument()
    })
  })

  describe('Batch Status Updates', () => {
    it('should handle multiple rapid status updates correctly', async () => {
      renderWithProviders(<ProjectDetail />)

      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      const taskCard = screen.getByTestId('task-card-1')

      // Rapidly click multiple status updates
      const inProgressButton = within(taskCard).getByRole('button', { name: /mark in progress/i })
      await user.click(inProgressButton)

      // Immediately click done
      const doneButton = within(taskCard).getByRole('button', { name: /mark done/i })
      await user.click(doneButton)

      // Should end up in DONE state
      await waitFor(() => {
        expect(within(taskCard).getByText('DONE')).toBeInTheDocument()
      })

      // Should not show intermediate states
      expect(within(taskCard).queryByText('TODO')).not.toBeInTheDocument()
      expect(within(taskCard).queryByText('IN_PROGRESS')).not.toBeInTheDocument()
    })
  })

  describe('Status Update Accessibility', () => {
    it('should announce status changes to screen readers', async () => {
      renderWithProviders(<ProjectDetail />)

      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      const taskCard = screen.getByTestId('task-card-1')
      const inProgressButton = within(taskCard).getByRole('button', { name: /mark in progress/i })
      
      await user.click(inProgressButton)

      // Should have status announcement
      await waitFor(() => {
        const announcement = screen.getByText(/task status updated to in progress/i)
        expect(announcement).toBeInTheDocument()
        expect(announcement).toHaveAttribute('aria-live', 'polite')
      })
    })

    it('should provide proper button labels and ARIA attributes', async () => {
      renderWithProviders(<ProjectDetail />)

      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      const taskCard = screen.getByTestId('task-card-1')

      // Check button accessibility
      const inProgressButton = within(taskCard).getByRole('button', { name: /mark in progress/i })
      expect(inProgressButton).toHaveAttribute('aria-label', 'Mark task as in progress')

      const doneButton = within(taskCard).getByRole('button', { name: /mark done/i })
      expect(doneButton).toHaveAttribute('aria-label', 'Mark task as done')
    })

    it('should disable buttons during updates to prevent double-clicks', async () => {
      // Add delay to test button disabled state
      server.use(
        graphql.mutation('UpdateTask', async ({ variables }) => {
          await new Promise(resolve => setTimeout(resolve, 200))
          const { id, input } = variables as any
          
          return HttpResponse.json({
            data: {
              updateTask: {
                task: {
                  id,
                  title: input.title,
                  status: input.status,
                  // ... other required fields
                  createdAt: '2024-01-01T00:00:00Z',
                  updatedAt: new Date().toISOString(),
                  project: {
                    id: '1',
                    name: 'Test Project',
                    organization: { id: '1', slug: 'test-org' }
                  },
                  assignedTo: { id: '1', username: 'testuser', email: 'test@example.com' },
                  createdBy: { id: '1', username: 'testuser', email: 'test@example.com' }
                },
                errors: []
              }
            }
          })
        })
      )

      renderWithProviders(<ProjectDetail />)

      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      const taskCard = screen.getByTestId('task-card-1')
      const inProgressButton = within(taskCard).getByRole('button', { name: /mark in progress/i })
      
      await user.click(inProgressButton)

      // Button should be disabled during update
      expect(inProgressButton).toBeDisabled()

      // Wait for update to complete
      await waitFor(() => {
        expect(inProgressButton).not.toBeDisabled()
      }, { timeout: 500 })
    })
  })

  describe('Cache Updates', () => {
    it('should update Apollo cache immediately with optimistic response', async () => {
      const client = createTestApolloClient()
      
      renderWithProviders(<ProjectDetail />, { client })

      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      const taskCard = screen.getByTestId('task-card-1')
      const doneButton = within(taskCard).getByRole('button', { name: /mark done/i })
      
      await user.click(doneButton)

      // Cache should be updated immediately (optimistic)
      const cacheData = client.cache.extract()
      const taskInCache = Object.values(cacheData).find((item: any) => 
        item?.__typename === 'TaskType' && item?.id === '1'
      ) as any

      expect(taskInCache?.status).toBe('DONE')
    })
  })
})
