/**
 * Task Commenting Integration Tests
 * 
 * Tests the complete user interaction flow for task commenting including:
 * - Opening task detail panel
 * - Loading and displaying comments with pagination
 * - Adding new comments with validation
 * - Optimistic UI updates for comment creation
 * - Error handling and validation scenarios
 * - Keyboard shortcuts and accessibility
 * - Success and failure scenarios with MSW mocking
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { server } from '../mocks/server'
import { renderWithProviders, createTestApolloClient } from '../utils/apollo-test-utils'
import { ProjectDetail } from '../../pages/ProjectDetail'
import { graphql, HttpResponse } from 'msw'

// Mock the useParams hook
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useParams: () => ({ projectId: '1' }),
  }
})

describe('Task Commenting Integration Tests', () => {
  let user: ReturnType<typeof userEvent.setup>

  beforeEach(() => {
    user = userEvent.setup()
  })

  afterEach(() => {
    server.resetHandlers()
  })

  describe('Task Detail Panel and Comments Loading', () => {
    it('should open task detail panel when clicking task title', async () => {
      renderWithProviders(<ProjectDetail />)

      // Wait for tasks to load
      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      // Click on task title to open detail panel
      const taskTitle = screen.getByText('Test Task')
      await user.click(taskTitle)

      // Should open task detail modal
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument()
      })

      const modal = screen.getByRole('dialog')
      expect(within(modal).getByText('Test Task')).toBeInTheDocument()
      expect(within(modal).getByText('Comments')).toBeInTheDocument()
    })

    it('should load and display existing comments', async () => {
      renderWithProviders(<ProjectDetail />)

      // Open task detail panel
      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      const taskTitle = screen.getByText('Test Task')
      await user.click(taskTitle)

      const modal = screen.getByRole('dialog')

      // Should load and display comments
      await waitFor(() => {
        expect(within(modal).getByText('This is a test comment')).toBeInTheDocument()
      })

      // Should show comment metadata
      expect(within(modal).getByText('testuser')).toBeInTheDocument()
      expect(within(modal).getByText(/just now|ago/)).toBeInTheDocument()
    })

    it('should show empty state when no comments exist', async () => {
      // Override handler to return empty comments
      server.use(
        graphql.query('GetTaskComments', () => {
          return HttpResponse.json({
            data: {
              taskComments: {
                edges: [],
                pageInfo: {
                  hasNextPage: false,
                  hasPreviousPage: false,
                  startCursor: null,
                  endCursor: null
                },
                totalCount: 0
              }
            }
          })
        })
      )

      renderWithProviders(<ProjectDetail />)

      // Open task detail panel
      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      const taskTitle = screen.getByText('Test Task')
      await user.click(taskTitle)

      const modal = screen.getByRole('dialog')

      // Should show empty state
      await waitFor(() => {
        expect(within(modal).getByText('No comments yet')).toBeInTheDocument()
      })

      expect(within(modal).getByText('Be the first to comment')).toBeInTheDocument()
    })

    it('should handle comments loading errors', async () => {
      // Mock error response for comments
      server.use(
        graphql.query('GetTaskComments', () => {
          return HttpResponse.error()
        })
      )

      renderWithProviders(<ProjectDetail />)

      // Open task detail panel
      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      const taskTitle = screen.getByText('Test Task')
      await user.click(taskTitle)

      const modal = screen.getByRole('dialog')

      // Should show error state
      await waitFor(() => {
        expect(within(modal).getByText(/failed to load comments/i)).toBeInTheDocument()
      })

      // Should show retry button
      expect(within(modal).getByRole('button', { name: /retry/i })).toBeInTheDocument()
    })
  })

  describe('Comment Creation - Success Scenarios', () => {
    it('should successfully add a new comment', async () => {
      renderWithProviders(<ProjectDetail />)

      // Open task detail panel
      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      const taskTitle = screen.getByText('Test Task')
      await user.click(taskTitle)

      const modal = screen.getByRole('dialog')

      // Find comment input
      const commentInput = within(modal).getByPlaceholderText(/add a comment/i)
      expect(commentInput).toBeInTheDocument()

      // Type comment
      await user.type(commentInput, 'This is a new test comment')

      // Submit comment
      const submitButton = within(modal).getByRole('button', { name: /add comment/i })
      await user.click(submitButton)

      // Should show success feedback
      await waitFor(() => {
        expect(screen.getByText(/comment added/i)).toBeInTheDocument()
      })

      // Comment should appear in the list
      expect(within(modal).getByText('This is a new test comment')).toBeInTheDocument()

      // Input should be cleared
      expect(commentInput).toHaveValue('')
    })

    it('should support keyboard shortcut (Cmd+Enter) for comment submission', async () => {
      renderWithProviders(<ProjectDetail />)

      // Open task detail panel
      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      const taskTitle = screen.getByText('Test Task')
      await user.click(taskTitle)

      const modal = screen.getByRole('dialog')
      const commentInput = within(modal).getByPlaceholderText(/add a comment/i)

      // Type comment
      await user.type(commentInput, 'Comment via keyboard shortcut')

      // Use Cmd+Enter to submit
      await user.keyboard('{Meta>}{Enter}{/Meta}')

      // Should submit comment
      await waitFor(() => {
        expect(screen.getByText(/comment added/i)).toBeInTheDocument()
      })

      expect(within(modal).getByText('Comment via keyboard shortcut')).toBeInTheDocument()
    })

    it('should show optimistic update immediately before server response', async () => {
      // Add delay to mutation to test optimistic updates
      server.use(
        graphql.mutation('AddTaskComment', async ({ variables }) => {
          await new Promise(resolve => setTimeout(resolve, 500))
          const { input } = variables as any
          
          return HttpResponse.json({
            data: {
              addTaskComment: {
                comment: {
                  id: '2',
                  content: input.content,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                  author: {
                    id: '1',
                    username: 'testuser',
                    email: 'test@example.com'
                  },
                  task: {
                    id: '1',
                    title: 'Test Task'
                  }
                },
                errors: []
              }
            }
          })
        })
      )

      renderWithProviders(<ProjectDetail />)

      // Open task detail panel
      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      const taskTitle = screen.getByText('Test Task')
      await user.click(taskTitle)

      const modal = screen.getByRole('dialog')
      const commentInput = within(modal).getByPlaceholderText(/add a comment/i)

      await user.type(commentInput, 'Optimistic comment test')

      const submitButton = within(modal).getByRole('button', { name: /add comment/i })
      await user.click(submitButton)

      // Should immediately show comment (optimistic update)
      expect(within(modal).getByText('Optimistic comment test')).toBeInTheDocument()

      // Should show loading indicator
      expect(within(modal).getByTestId('comment-submitting')).toBeInTheDocument()

      // Wait for server response
      await waitFor(() => {
        expect(within(modal).queryByTestId('comment-submitting')).not.toBeInTheDocument()
      }, { timeout: 1000 })

      // Comment should still be there after server confirmation
      expect(within(modal).getByText('Optimistic comment test')).toBeInTheDocument()
    })

    it('should allow canceling comment input', async () => {
      renderWithProviders(<ProjectDetail />)

      // Open task detail panel
      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      const taskTitle = screen.getByText('Test Task')
      await user.click(taskTitle)

      const modal = screen.getByRole('dialog')
      const commentInput = within(modal).getByPlaceholderText(/add a comment/i)

      // Type comment
      await user.type(commentInput, 'Comment to be canceled')

      // Click cancel button
      const cancelButton = within(modal).getByRole('button', { name: /cancel/i })
      await user.click(cancelButton)

      // Input should be cleared
      expect(commentInput).toHaveValue('')

      // Comment should not be submitted
      expect(within(modal).queryByText('Comment to be canceled')).not.toBeInTheDocument()
    })
  })

  describe('Comment Creation - Validation and Error Scenarios', () => {
    it('should validate required comment content', async () => {
      renderWithProviders(<ProjectDetail />)

      // Open task detail panel
      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      const taskTitle = screen.getByText('Test Task')
      await user.click(taskTitle)

      const modal = screen.getByRole('dialog')

      // Try to submit empty comment
      const submitButton = within(modal).getByRole('button', { name: /add comment/i })
      await user.click(submitButton)

      // Should show validation error
      await waitFor(() => {
        expect(within(modal).getByText(/comment cannot be empty/i)).toBeInTheDocument()
      })

      // Comment input should be marked as invalid
      const commentInput = within(modal).getByPlaceholderText(/add a comment/i)
      expect(commentInput).toHaveAttribute('aria-invalid', 'true')
    })

    it('should handle server validation errors', async () => {
      // Mock server validation error
      server.use(
        graphql.mutation('AddTaskComment', () => {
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
        })
      )

      renderWithProviders(<ProjectDetail />)

      // Open task detail panel
      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      const taskTitle = screen.getByText('Test Task')
      await user.click(taskTitle)

      const modal = screen.getByRole('dialog')
      const commentInput = within(modal).getByPlaceholderText(/add a comment/i)

      // Type and submit comment
      await user.type(commentInput, 'Test comment')

      const submitButton = within(modal).getByRole('button', { name: /add comment/i })
      await user.click(submitButton)

      // Should show server validation error
      await waitFor(() => {
        expect(within(modal).getByText(/content is required/i)).toBeInTheDocument()
      })

      // Comment should not appear in list
      expect(within(modal).queryByText('Test comment')).not.toBeInTheDocument()
    })

    it('should handle permission denied errors', async () => {
      // Mock permission denied error
      server.use(
        graphql.mutation('AddTaskComment', () => {
          return HttpResponse.json({
            data: {
              addTaskComment: {
                comment: null,
                errors: [{
                  code: 'PERMISSION_DENIED',
                  message: 'Authentication required to add comments',
                  field: null
                }]
              }
            }
          })
        })
      )

      renderWithProviders(<ProjectDetail />)

      // Open task detail panel
      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      const taskTitle = screen.getByText('Test Task')
      await user.click(taskTitle)

      const modal = screen.getByRole('dialog')
      const commentInput = within(modal).getByPlaceholderText(/add a comment/i)

      await user.type(commentInput, 'Unauthorized comment')

      const submitButton = within(modal).getByRole('button', { name: /add comment/i })
      await user.click(submitButton)

      // Should show permission error
      await waitFor(() => {
        expect(screen.getByText(/authentication required/i)).toBeInTheDocument()
      })
    })

    it('should handle network errors and allow retry', async () => {
      // Mock network error
      server.use(
        graphql.mutation('AddTaskComment', () => {
          return HttpResponse.error()
        })
      )

      renderWithProviders(<ProjectDetail />)

      // Open task detail panel
      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      const taskTitle = screen.getByText('Test Task')
      await user.click(taskTitle)

      const modal = screen.getByRole('dialog')
      const commentInput = within(modal).getByPlaceholderText(/add a comment/i)

      await user.type(commentInput, 'Network error comment')

      const submitButton = within(modal).getByRole('button', { name: /add comment/i })
      await user.click(submitButton)

      // Should show network error
      await waitFor(() => {
        expect(screen.getByText(/network error/i)).toBeInTheDocument()
      })

      // Should show retry option
      expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument()

      // Comment should be rolled back from optimistic update
      expect(within(modal).queryByText('Network error comment')).not.toBeInTheDocument()
    })

    it('should rollback optimistic update on server error', async () => {
      // Mock server error
      server.use(
        graphql.mutation('AddTaskComment', () => {
          return HttpResponse.json({
            data: {
              addTaskComment: {
                comment: null,
                errors: [{
                  code: 'INTERNAL_ERROR',
                  message: 'Failed to save comment',
                  field: null
                }]
              }
            }
          })
        })
      )

      renderWithProviders(<ProjectDetail />)

      // Open task detail panel
      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      const taskTitle = screen.getByText('Test Task')
      await user.click(taskTitle)

      const modal = screen.getByRole('dialog')
      const commentInput = within(modal).getByPlaceholderText(/add a comment/i)

      await user.type(commentInput, 'Comment to be rolled back')

      const submitButton = within(modal).getByRole('button', { name: /add comment/i })
      await user.click(submitButton)

      // Should initially show optimistic comment
      expect(within(modal).getByText('Comment to be rolled back')).toBeInTheDocument()

      // Wait for server error and rollback
      await waitFor(() => {
        expect(within(modal).queryByText('Comment to be rolled back')).not.toBeInTheDocument()
      })

      // Should show error message
      expect(screen.getByText(/failed to save comment/i)).toBeInTheDocument()
    })
  })

  describe('Comment Pagination', () => {
    it('should load more comments when clicking load more button', async () => {
      // Mock paginated comments response
      server.use(
        graphql.query('GetTaskComments', ({ variables }) => {
          const { after } = variables as any
          
          if (!after) {
            // First page
            return HttpResponse.json({
              data: {
                taskComments: {
                  edges: [{
                    node: {
                      id: '1',
                      content: 'First comment',
                      createdAt: '2024-01-01T00:00:00Z',
                      updatedAt: '2024-01-01T00:00:00Z',
                      author: {
                        id: '1',
                        username: 'testuser',
                        email: 'test@example.com'
                      },
                      task: {
                        id: '1',
                        title: 'Test Task'
                      }
                    },
                    cursor: 'cursor-1'
                  }],
                  pageInfo: {
                    hasNextPage: true,
                    hasPreviousPage: false,
                    startCursor: 'cursor-1',
                    endCursor: 'cursor-1'
                  },
                  totalCount: 2
                }
              }
            })
          } else {
            // Second page
            return HttpResponse.json({
              data: {
                taskComments: {
                  edges: [{
                    node: {
                      id: '2',
                      content: 'Second comment',
                      createdAt: '2024-01-02T00:00:00Z',
                      updatedAt: '2024-01-02T00:00:00Z',
                      author: {
                        id: '1',
                        username: 'testuser',
                        email: 'test@example.com'
                      },
                      task: {
                        id: '1',
                        title: 'Test Task'
                      }
                    },
                    cursor: 'cursor-2'
                  }],
                  pageInfo: {
                    hasNextPage: false,
                    hasPreviousPage: true,
                    startCursor: 'cursor-2',
                    endCursor: 'cursor-2'
                  },
                  totalCount: 2
                }
              }
            })
          }
        })
      )

      renderWithProviders(<ProjectDetail />)

      // Open task detail panel
      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      const taskTitle = screen.getByText('Test Task')
      await user.click(taskTitle)

      const modal = screen.getByRole('dialog')

      // Should show first comment and load more button
      await waitFor(() => {
        expect(within(modal).getByText('First comment')).toBeInTheDocument()
      })

      expect(within(modal).getByRole('button', { name: /load more/i })).toBeInTheDocument()

      // Click load more
      const loadMoreButton = within(modal).getByRole('button', { name: /load more/i })
      await user.click(loadMoreButton)

      // Should load second comment
      await waitFor(() => {
        expect(within(modal).getByText('Second comment')).toBeInTheDocument()
      })

      // Both comments should be visible
      expect(within(modal).getByText('First comment')).toBeInTheDocument()

      // Load more button should be hidden (no more pages)
      expect(within(modal).queryByRole('button', { name: /load more/i })).not.toBeInTheDocument()
    })
  })

  describe('Accessibility', () => {
    it('should have proper ARIA labels and roles for comment section', async () => {
      renderWithProviders(<ProjectDetail />)

      // Open task detail panel
      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      const taskTitle = screen.getByText('Test Task')
      await user.click(taskTitle)

      const modal = screen.getByRole('dialog')

      // Should have proper comment section structure
      expect(within(modal).getByRole('region', { name: /comments/i })).toBeInTheDocument()
      
      // Comment input should have proper labels
      const commentInput = within(modal).getByLabelText(/add a comment/i)
      expect(commentInput).toBeInTheDocument()

      // Submit button should be properly labeled
      expect(within(modal).getByRole('button', { name: /add comment/i })).toBeInTheDocument()
    })

    it('should announce comment additions to screen readers', async () => {
      renderWithProviders(<ProjectDetail />)

      // Open task detail panel
      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      const taskTitle = screen.getByText('Test Task')
      await user.click(taskTitle)

      const modal = screen.getByRole('dialog')
      const commentInput = within(modal).getByPlaceholderText(/add a comment/i)

      await user.type(commentInput, 'Accessibility test comment')

      const submitButton = within(modal).getByRole('button', { name: /add comment/i })
      await user.click(submitButton)

      // Should announce comment addition
      await waitFor(() => {
        const announcement = screen.getByText(/comment added successfully/i)
        expect(announcement).toBeInTheDocument()
        expect(announcement).toHaveAttribute('aria-live', 'polite')
      })
    })

    it('should support keyboard navigation in comment section', async () => {
      renderWithProviders(<ProjectDetail />)

      // Open task detail panel
      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      const taskTitle = screen.getByText('Test Task')
      await user.click(taskTitle)

      const modal = screen.getByRole('dialog')

      // Tab to comment input
      const commentInput = within(modal).getByPlaceholderText(/add a comment/i)
      commentInput.focus()
      expect(commentInput).toHaveFocus()

      // Tab to submit button
      await user.tab()
      const submitButton = within(modal).getByRole('button', { name: /add comment/i })
      expect(submitButton).toHaveFocus()

      // Tab to cancel button
      await user.tab()
      const cancelButton = within(modal).getByRole('button', { name: /cancel/i })
      expect(cancelButton).toHaveFocus()
    })
  })

  describe('Cache Updates', () => {
    it('should update Apollo cache immediately with optimistic response', async () => {
      const client = createTestApolloClient()
      
      renderWithProviders(<ProjectDetail />, { client })

      // Open task detail panel
      await waitFor(() => {
        expect(screen.getByText('Test Task')).toBeInTheDocument()
      })

      const taskTitle = screen.getByText('Test Task')
      await user.click(taskTitle)

      const modal = screen.getByRole('dialog')
      const commentInput = within(modal).getByPlaceholderText(/add a comment/i)

      await user.type(commentInput, 'Cache test comment')

      const submitButton = within(modal).getByRole('button', { name: /add comment/i })
      await user.click(submitButton)

      // Cache should be updated immediately (optimistic)
      const cacheData = client.cache.extract()
      const commentsInCache = Object.values(cacheData).filter((item: any) => 
        item?.__typename === 'TaskCommentType'
      )

      // Should have at least 2 comments (original + new optimistic)
      expect(commentsInCache.length).toBeGreaterThanOrEqual(2)

      // Find the optimistic comment
      const optimisticComment = commentsInCache.find((comment: any) => 
        comment?.content === 'Cache test comment'
      ) as any

      expect(optimisticComment).toBeDefined()
      expect(optimisticComment.content).toBe('Cache test comment')
    })
  })
})
