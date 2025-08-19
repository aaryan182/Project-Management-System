/**
 * Projects List Integration Tests
 * 
 * Tests the complete user interaction flow for the projects list page including:
 * - Loading and displaying projects
 * - Filtering by status
 * - Creating new projects with validation
 * - Error handling for network failures
 * - Success and failure scenarios with MSW mocking
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { server } from '../mocks/server'
import { errorHandlers, handlers } from '../mocks/handlers'
import { renderWithProviders, waitForApollo } from '../utils/apollo-test-utils'
import { Projects } from '../../pages/Projects'
import { graphql, HttpResponse } from 'msw'

describe('Projects List Integration Tests', () => {
  let user: ReturnType<typeof userEvent.setup>

  beforeEach(() => {
    user = userEvent.setup()
  })

  afterEach(() => {
    server.resetHandlers()
  })

  describe('Loading and Display', () => {
    it('should display loading skeletons while fetching projects', async () => {
      // Add a delay to the handler to test loading state
      server.use(
        graphql.query('GetProjects', async () => {
          await new Promise(resolve => setTimeout(resolve, 100))
          return HttpResponse.json({
            data: {
              projects: {
                edges: [],
                pageInfo: {
                  hasNextPage: false,
                  hasPreviousPage: false,
                  startCursor: null,
                  endCursor: null
                }
              }
            }
          })
        })
      )

      renderWithProviders(<Projects />)

      // Should show loading skeletons
      expect(screen.getByTestId('project-loading-skeleton')).toBeInTheDocument()
      
      // Wait for loading to complete
      await waitFor(() => {
        expect(screen.queryByTestId('project-loading-skeleton')).not.toBeInTheDocument()
      }, { timeout: 2000 })
    })

    it('should display projects list with correct data', async () => {
      renderWithProviders(<Projects />)

      await waitFor(() => {
        expect(screen.getByText('Test Project')).toBeInTheDocument()
      })

      // Check project details are displayed
      expect(screen.getByText('A test project for E2E testing')).toBeInTheDocument()
      expect(screen.getByText('ACTIVE')).toBeInTheDocument()
      
      // Check project statistics
      expect(screen.getByText('5 tasks')).toBeInTheDocument()
      expect(screen.getByText('2 completed')).toBeInTheDocument()
      expect(screen.getByText('40%')).toBeInTheDocument()
    })

    it('should display empty state when no projects exist', async () => {
      // Override handler to return empty projects
      server.use(
        graphql.query('GetProjects', () => {
          return HttpResponse.json({
            data: {
              projects: {
                edges: [],
                pageInfo: {
                  hasNextPage: false,
                  hasPreviousPage: false,
                  startCursor: null,
                  endCursor: null
                }
              }
            }
          })
        })
      )

      renderWithProviders(<Projects />)

      await waitFor(() => {
        expect(screen.getByText('No projects yet')).toBeInTheDocument()
      })

      expect(screen.getByText('Create your first project to get started')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /create project/i })).toBeInTheDocument()
    })
  })

  describe('Filtering', () => {
    it('should filter projects by status', async () => {
      renderWithProviders(<Projects />)

      // Wait for initial load
      await waitFor(() => {
        expect(screen.getByText('Test Project')).toBeInTheDocument()
      })

      // Click on status filter dropdown
      const statusFilter = screen.getByRole('button', { name: /all projects/i })
      await user.click(statusFilter)

      // Select "Completed" filter
      const completedOption = screen.getByRole('option', { name: /completed/i })
      await user.click(completedOption)

      // Should trigger new query with status filter
      await waitFor(() => {
        // Since our mock project is ACTIVE, it should be filtered out
        expect(screen.queryByText('Test Project')).not.toBeInTheDocument()
      })

      // Should show empty state for completed projects
      expect(screen.getByText('No projects found')).toBeInTheDocument()
    })

    it('should clear filters and show all projects', async () => {
      renderWithProviders(<Projects />)

      // Apply a filter first
      const statusFilter = screen.getByRole('button', { name: /all projects/i })
      await user.click(statusFilter)
      
      const completedOption = screen.getByRole('option', { name: /completed/i })
      await user.click(completedOption)

      await waitFor(() => {
        expect(screen.getByText('No projects found')).toBeInTheDocument()
      })

      // Clear filter
      const clearFilters = screen.getByRole('button', { name: /clear filters/i })
      await user.click(clearFilters)

      // Should show all projects again
      await waitFor(() => {
        expect(screen.getByText('Test Project')).toBeInTheDocument()
      })
    })
  })

  describe('Project Creation - Success Scenarios', () => {
    it('should successfully create a new project', async () => {
      renderWithProviders(<Projects />)

      // Wait for initial load
      await waitFor(() => {
        expect(screen.getByText('Test Project')).toBeInTheDocument()
      })

      // Click create project button
      const createButton = screen.getByRole('button', { name: /create project/i })
      await user.click(createButton)

      // Should open modal
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument()
      })

      const modal = screen.getByRole('dialog')

      // Fill out form
      const nameInput = within(modal).getByLabelText(/project name/i)
      const descriptionInput = within(modal).getByLabelText(/description/i)
      
      await user.type(nameInput, 'New Test Project')
      await user.type(descriptionInput, 'Description for new project')

      // Submit form
      const submitButton = within(modal).getByRole('button', { name: /create project/i })
      await user.click(submitButton)

      // Should show success message
      await waitFor(() => {
        expect(screen.getByText(/project created successfully/i)).toBeInTheDocument()
      })

      // Modal should close
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      })

      // Should refresh the projects list (would show new project in real scenario)
      // In our mock, we return the same projects, but the query is triggered
    })

    it('should handle form validation and show field-specific errors', async () => {
      renderWithProviders(<Projects />)

      // Open create project modal
      const createButton = screen.getByRole('button', { name: /create project/i })
      await user.click(createButton)

      const modal = screen.getByRole('dialog')

      // Try to submit without filling required fields
      const submitButton = within(modal).getByRole('button', { name: /create project/i })
      await user.click(submitButton)

      // Should show validation error
      await waitFor(() => {
        expect(within(modal).getByText(/name is required/i)).toBeInTheDocument()
      })

      // Error should be associated with the correct field
      const nameInput = within(modal).getByLabelText(/project name/i)
      expect(nameInput).toHaveAttribute('aria-invalid', 'true')
    })

    it('should allow canceling project creation', async () => {
      renderWithProviders(<Projects />)

      // Open modal
      const createButton = screen.getByRole('button', { name: /create project/i })
      await user.click(createButton)

      const modal = screen.getByRole('dialog')

      // Fill some data
      const nameInput = within(modal).getByLabelText(/project name/i)
      await user.type(nameInput, 'Project to cancel')

      // Click cancel
      const cancelButton = within(modal).getByRole('button', { name: /cancel/i })
      await user.click(cancelButton)

      // Modal should close
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      })

      // No new project should be created (no success message)
      expect(screen.queryByText(/project created successfully/i)).not.toBeInTheDocument()
    })
  })

  describe('Project Creation - Failure Scenarios', () => {
    it('should handle server validation errors', async () => {
      // Override handler to return validation error
      server.use(
        graphql.mutation('CreateProject', () => {
          return HttpResponse.json({
            data: {
              createProject: {
                project: null,
                errors: [{
                  code: 'VALIDATION_ERROR',
                  message: 'Project name already exists in this organization',
                  field: 'name'
                }]
              }
            }
          })
        })
      )

      renderWithProviders(<Projects />)

      // Open modal and fill form
      const createButton = screen.getByRole('button', { name: /create project/i })
      await user.click(createButton)

      const modal = screen.getByRole('dialog')
      const nameInput = within(modal).getByLabelText(/project name/i)
      
      await user.type(nameInput, 'Duplicate Project Name')

      // Submit form
      const submitButton = within(modal).getByRole('button', { name: /create project/i })
      await user.click(submitButton)

      // Should show server validation error
      await waitFor(() => {
        expect(within(modal).getByText(/project name already exists/i)).toBeInTheDocument()
      })

      // Modal should remain open
      expect(screen.getByRole('dialog')).toBeInTheDocument()

      // Field should be marked as invalid
      expect(nameInput).toHaveAttribute('aria-invalid', 'true')
    })

    it('should handle authorization errors', async () => {
      // Override handler to return unauthorized error
      server.use(
        graphql.mutation('CreateProject', () => {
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
        })
      )

      renderWithProviders(<Projects />)

      // Open modal and fill form
      const createButton = screen.getByRole('button', { name: /create project/i })
      await user.click(createButton)

      const modal = screen.getByRole('dialog')
      const nameInput = within(modal).getByLabelText(/project name/i)
      
      await user.type(nameInput, 'Test Project')

      // Submit form
      const submitButton = within(modal).getByRole('button', { name: /create project/i })
      await user.click(submitButton)

      // Should show authorization error
      await waitFor(() => {
        expect(screen.getByText(/organization context required/i)).toBeInTheDocument()
      })

      // Should show error as toast notification
      expect(screen.getByRole('alert')).toBeInTheDocument()
    })

    it('should handle network errors gracefully', async () => {
      // Override handler to simulate network error
      server.use(
        graphql.mutation('CreateProject', () => {
          return HttpResponse.error()
        })
      )

      renderWithProviders(<Projects />)

      // Open modal and fill form
      const createButton = screen.getByRole('button', { name: /create project/i })
      await user.click(createButton)

      const modal = screen.getByRole('dialog')
      const nameInput = within(modal).getByLabelText(/project name/i)
      
      await user.type(nameInput, 'Test Project')

      // Submit form
      const submitButton = within(modal).getByRole('button', { name: /create project/i })
      await user.click(submitButton)

      // Should show network error message
      await waitFor(() => {
        expect(screen.getByText(/network error/i)).toBeInTheDocument()
      })

      // Should show retry option
      expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument()
    })
  })

  describe('Error Handling for Projects List', () => {
    it('should handle network errors when loading projects', async () => {
      // Use error handlers that simulate network failure
      server.use(...errorHandlers.slice(0, 1)) // Use network error handler

      renderWithProviders(<Projects />)

      // Should show error state
      await waitFor(() => {
        expect(screen.getByText(/failed to load projects/i)).toBeInTheDocument()
      })

      // Should show retry button
      expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument()
    })

    it('should allow retrying after network error', async () => {
      // Start with error handler
      server.use(...errorHandlers.slice(0, 1))

      renderWithProviders(<Projects />)

      // Wait for error state
      await waitFor(() => {
        expect(screen.getByText(/failed to load projects/i)).toBeInTheDocument()
      })

      // Reset to normal handlers
      server.resetHandlers(...handlers)

      // Click retry
      const retryButton = screen.getByRole('button', { name: /retry/i })
      await user.click(retryButton)

      // Should load projects successfully
      await waitFor(() => {
        expect(screen.getByText('Test Project')).toBeInTheDocument()
      })

      // Error message should be gone
      expect(screen.queryByText(/failed to load projects/i)).not.toBeInTheDocument()
    })

    it('should handle GraphQL errors with proper error codes', async () => {
      // Use unauthorized error handler
      server.use(...errorHandlers.slice(2, 3))

      renderWithProviders(<Projects />)

      // Should show authorization error
      await waitFor(() => {
        expect(screen.getByText(/x-org-slug header is required/i)).toBeInTheDocument()
      })

      // Should suggest proper action
      expect(screen.getByText(/please select an organization/i)).toBeInTheDocument()
    })
  })

  describe('View Toggle', () => {
    it('should toggle between grid and list views', async () => {
      renderWithProviders(<Projects />)

      // Wait for projects to load
      await waitFor(() => {
        expect(screen.getByText('Test Project')).toBeInTheDocument()
      })

      // Should start in grid view
      const gridContainer = screen.getByTestId('projects-grid')
      expect(gridContainer).toHaveClass('grid')

      // Click list view toggle
      const listViewButton = screen.getByRole('button', { name: /list view/i })
      await user.click(listViewButton)

      // Should switch to list view
      const listContainer = screen.getByTestId('projects-list')
      expect(listContainer).toHaveClass('space-y-4')

      // Click grid view toggle
      const gridViewButton = screen.getByRole('button', { name: /grid view/i })
      await user.click(gridViewButton)

      // Should switch back to grid view
      expect(screen.getByTestId('projects-grid')).toHaveClass('grid')
    })
  })

  describe('Accessibility', () => {
    it('should have proper ARIA labels and roles', async () => {
      renderWithProviders(<Projects />)

      // Wait for content to load
      await waitFor(() => {
        expect(screen.getByText('Test Project')).toBeInTheDocument()
      })

      // Check main content area
      expect(screen.getByRole('main')).toBeInTheDocument()

      // Check filter controls
      expect(screen.getByRole('button', { name: /all projects/i })).toBeInTheDocument()

      // Check view toggle buttons
      expect(screen.getByRole('button', { name: /grid view/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /list view/i })).toBeInTheDocument()

      // Check create button
      expect(screen.getByRole('button', { name: /create project/i })).toBeInTheDocument()
    })

    it('should support keyboard navigation', async () => {
      renderWithProviders(<Projects />)

      // Wait for content to load
      await waitFor(() => {
        expect(screen.getByText('Test Project')).toBeInTheDocument()
      })

      // Tab through interactive elements
      await user.tab()
      expect(screen.getByRole('button', { name: /all projects/i })).toHaveFocus()

      await user.tab()
      expect(screen.getByRole('button', { name: /grid view/i })).toHaveFocus()

      await user.tab()
      expect(screen.getByRole('button', { name: /list view/i })).toHaveFocus()

      await user.tab()
      expect(screen.getByRole('button', { name: /create project/i })).toHaveFocus()
    })

    it('should announce loading states to screen readers', async () => {
      // Add delay to test loading state
      server.use(
        graphql.query('GetProjects', async () => {
          await new Promise(resolve => setTimeout(resolve, 100))
          return HttpResponse.json({
            data: {
              projects: {
                edges: [],
                pageInfo: {
                  hasNextPage: false,
                  hasPreviousPage: false,
                  startCursor: null,
                  endCursor: null
                }
              }
            }
          })
        })
      )

      renderWithProviders(<Projects />)

      // Should have loading announcement
      expect(screen.getByText(/loading projects/i)).toBeInTheDocument()
      expect(screen.getByText(/loading projects/i)).toHaveAttribute('aria-live', 'polite')
    })
  })
})
