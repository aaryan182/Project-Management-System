import React from 'react'
import { render, RenderOptions } from '@testing-library/react'
import { ApolloClient, InMemoryCache, ApolloProvider, createHttpLink } from '@apollo/client'
import { setContext } from '@apollo/client/link/context'
import { BrowserRouter } from 'react-router-dom'
import { ToastProvider } from '../../components/providers/ToastProvider'
import { OrganizationContext } from '../../contexts/OrganizationContext'

// Mock organization for testing
const mockOrganization = {
  id: '1',
  name: 'Test Organization',
  slug: 'test-org',
  description: 'A test organization for E2E testing'
}

// Create Apollo Client for testing
export function createTestApolloClient() {
  const httpLink = createHttpLink({
    uri: 'http://localhost:8000/graphql/'
  })

  const authLink = setContext((_, { headers }) => {
    return {
      headers: {
        ...headers,
        'X-Org-Slug': mockOrganization.slug,
      }
    }
  })

  return new ApolloClient({
    link: authLink.concat(httpLink),
    cache: new InMemoryCache({
      typePolicies: {
        Query: {
          fields: {
            projects: {
              keyArgs: ['status'],
              merge(existing, incoming) {
                if (!existing) return incoming
                if (!incoming) return existing
                
                return {
                  ...incoming,
                  edges: [...existing.edges, ...incoming.edges],
                }
              },
            },
            tasks: {
              keyArgs: ['projectId', 'status', 'assigneeId'],
              merge(existing, incoming) {
                if (!existing) return incoming
                if (!incoming) return existing
                
                return {
                  ...incoming,
                  edges: [...existing.edges, ...incoming.edges],
                }
              },
            },
          },
        },
        Project: {
          keyFields: ['id'],
        },
        Task: {
          keyFields: ['id'],
        },
        TaskComment: {
          keyFields: ['id'],
        },
        User: {
          keyFields: ['id'],
        },
        Organization: {
          keyFields: ['id'],
        },
      },
    }),
    defaultOptions: {
      watchQuery: {
        errorPolicy: 'all',
      },
      query: {
        errorPolicy: 'all',
      },
    },
  })
}

// Test wrapper component
interface TestWrapperProps {
  children: React.ReactNode
  client?: ApolloClient<any>
  organization?: typeof mockOrganization
}

export function TestWrapper({ 
  children, 
  client = createTestApolloClient(),
  organization = mockOrganization 
}: TestWrapperProps) {
  return (
    <BrowserRouter>
      <ApolloProvider client={client}>
        <OrganizationContext.Provider value={{ 
          organization, 
          setOrganization: () => {} 
        }}>
          <ToastProvider>
            {children}
          </ToastProvider>
        </OrganizationContext.Provider>
      </ApolloProvider>
    </BrowserRouter>
  )
}

// Custom render function with providers
export function renderWithProviders(
  ui: React.ReactElement,
  options: RenderOptions & {
    client?: ApolloClient<any>
    organization?: typeof mockOrganization
  } = {}
) {
  const { client, organization, ...renderOptions } = options

  function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <TestWrapper client={client} organization={organization}>
        {children}
      </TestWrapper>
    )
  }

  return render(ui, { wrapper: Wrapper, ...renderOptions })
}

// Helper to wait for Apollo queries to complete
export async function waitForApollo() {
  // Wait a tick for Apollo to process
  await new Promise(resolve => setTimeout(resolve, 0))
}
