# E2E-lite Testing Guide

## Overview

This project implements comprehensive E2E-lite testing covering both backend GraphQL contract tests and frontend interaction tests. The testing strategy focuses on:

- **Backend**: GraphQL API contract validation with pytest
- **Frontend**: User interaction testing with Vitest, Testing Library, and MSW
- **Integration**: End-to-end workflows with mocked external dependencies

## Architecture

### Backend Testing (Python/Django)

```
backend/
├── conftest.py                    # Pytest configuration and fixtures
├── test_graphql_contracts.py      # GraphQL contract tests
├── pytest.ini                    # Pytest settings
└── requirements.txt               # Testing dependencies
```

### Frontend Testing (React/TypeScript)

```
frontend/
├── src/test/
│   ├── setup.ts                  # Test setup and MSW integration
│   ├── mocks/
│   │   ├── server.ts            # MSW server setup
│   │   └── handlers.ts          # GraphQL mock handlers
│   ├── utils/
│   │   └── apollo-test-utils.tsx # Apollo Client test utilities
│   └── integration/
│       ├── projects-list.test.tsx
│       ├── task-status-updates.test.tsx
│       └── task-commenting.test.tsx
├── vitest.config.ts              # Vitest configuration
└── package.json                  # Testing dependencies
```

## Backend Testing

### Setup

1. **Install Dependencies**:

   ```bash
   cd backend
   pip install -r requirements.txt
   ```

2. **Database Configuration**:
   Tests use Django's test database with automatic setup/teardown.

3. **Run Tests**:

   ```bash
   # Run all tests
   pytest

   # Run with coverage
   pytest --cov=core

   # Run specific test categories
   pytest -m graphql
   pytest -m integration
   ```

### GraphQL Contract Tests

The contract tests validate:

#### Query/Mutation Shapes

- Response structure consistency
- Required fields presence
- Nested object structures
- Pagination format (Relay-style connections)

#### Validation and Error Handling

- Input validation with proper error codes
- Field-specific error messages
- Error response consistency
- HTTP status code mapping

#### Organization Scoping

- Multi-tenant access control
- Authorization header validation
- Cross-organization data isolation
- Permission-based access

#### Error Codes Tested

- `VALIDATION_ERROR`: Input validation failures
- `NOT_FOUND`: Resource not found
- `PERMISSION_DENIED`: Authentication required
- `UNAUTHORIZED`: Missing organization context
- `FORBIDDEN`: Cross-organization access
- `INTERNAL_ERROR`: Server errors

### Example Test Structure

```python
@pytest.mark.graphql
@pytest.mark.django_db
class TestProjectMutations:
    def test_create_project_mutation_success_shape(self, graphql_client, authenticated_request):
        # Test successful mutation response structure

    def test_create_project_validation_error_shape(self, graphql_client):
        # Test validation error response format

    def test_create_project_unauthorized_error_code(self, graphql_client):
        # Test authorization error scenarios
```

## Frontend Testing

### Setup

1. **Install Dependencies**:

   ```bash
   cd frontend
   npm install
   ```

2. **Run Tests**:

   ```bash
   # Run all tests
   npm test

   # Run tests in watch mode
   npm run test

   # Run with UI
   npm run test:ui

   # Generate coverage report
   npm run coverage
   ```

### MSW (Mock Service Worker) Setup

MSW intercepts network requests and provides controlled responses:

#### GraphQL Handlers

- Success scenarios with realistic data
- Error scenarios (validation, network, server)
- Pagination support
- Optimistic response testing

#### Error Simulation

```typescript
// Network error
graphql.query("GetProjects", () => HttpResponse.error());

// Server error with GraphQL error format
graphql.mutation("CreateProject", () =>
  HttpResponse.json({
    data: {
      createProject: {
        project: null,
        errors: [{ code: "VALIDATION_ERROR", message: "Name required", field: "name" }],
      },
    },
  })
);
```

### Test Categories

#### 1. Projects List Integration Tests

**File**: `src/test/integration/projects-list.test.tsx`

**Coverage**:

- Loading states with skeleton placeholders
- Project data display and formatting
- Filtering by status with real-time updates
- Create project modal with form validation
- Success/failure scenarios for project creation
- Network error handling with retry functionality
- Empty states and error states
- View toggle (grid/list) functionality
- Accessibility compliance (ARIA, keyboard navigation)

**Key Test Scenarios**:

```typescript
// Loading state
it("should display loading skeletons while fetching projects");

// Data display
it("should display projects list with correct data");

// Form validation
it("should handle form validation and show field-specific errors");

// Error handling
it("should handle network errors gracefully");

// Accessibility
it("should support keyboard navigation");
```

#### 2. Task Status Updates Integration Tests

**File**: `src/test/integration/task-status-updates.test.tsx`

**Coverage**:

- Optimistic UI updates with immediate feedback
- Status transitions (TODO → IN_PROGRESS → DONE)
- Board view column updates in real-time
- Project statistics recalculation
- Error handling with rollback functionality
- Batch update scenarios
- Apollo Cache management
- Accessibility announcements

**Key Test Scenarios**:

```typescript
// Optimistic updates
it("should immediately update task status in UI before server response");

// Board view updates
it("should update task in board view columns immediately");

// Error rollback
it("should rollback optimistic update on server error");

// Statistics updates
it("should update project statistics immediately when task status changes");
```

#### 3. Task Commenting Integration Tests

**File**: `src/test/integration/task-commenting.test.tsx`

**Coverage**:

- Task detail panel opening and navigation
- Comment loading with pagination
- Comment creation with validation
- Optimistic comment display
- Keyboard shortcuts (Cmd+Enter)
- Error handling and rollback
- Empty states and loading states
- Accessibility compliance
- Cache management

**Key Test Scenarios**:

```typescript
// Comment creation
it("should successfully add a new comment");

// Keyboard shortcuts
it("should support keyboard shortcut (Cmd+Enter) for comment submission");

// Optimistic updates
it("should show optimistic update immediately before server response");

// Error handling
it("should rollback optimistic update on server error");
```

### Apollo Client Testing

#### Test Utilities

- `createTestApolloClient()`: Pre-configured Apollo Client for tests
- `renderWithProviders()`: Custom render with all providers
- `TestWrapper`: Component wrapper with Apollo, Router, and Context providers

#### Cache Testing

- Optimistic response validation
- Cache update verification
- Multi-tenant cache isolation
- Pagination cache management

#### Example Usage

```typescript
const client = createTestApolloClient();
renderWithProviders(<Component />, { client });

// Verify cache updates
const cacheData = client.cache.extract();
expect(cacheData["Task:1"].status).toBe("DONE");
```

## Testing Best Practices

### 1. Test Structure

- **Arrange**: Set up test data and mocks
- **Act**: Perform user interactions
- **Assert**: Verify expected outcomes

### 2. User-Centric Testing

- Test user workflows, not implementation details
- Use semantic queries (getByRole, getByLabelText)
- Focus on user-visible behavior

### 3. Error Scenarios

- Test both success and failure paths
- Validate error messages and user feedback
- Ensure graceful degradation

### 4. Accessibility Testing

- Keyboard navigation support
- Screen reader announcements
- ARIA labels and roles
- Focus management

### 5. Performance Considerations

- Test loading states and skeletons
- Validate optimistic updates
- Check for unnecessary re-renders

## Continuous Integration

### GitHub Actions Example

```yaml
name: E2E-lite Tests

on: [push, pull_request]

jobs:
  backend-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Set up Python
        uses: actions/setup-python@v4
        with:
          python-version: "3.11"
      - name: Install dependencies
        run: |
          cd backend
          pip install -r requirements.txt
      - name: Run tests
        run: |
          cd backend
          pytest --cov=core --cov-report=xml
      - name: Upload coverage
        uses: codecov/codecov-action@v3

  frontend-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Set up Node.js
        uses: actions/setup-node@v3
        with:
          node-version: "18"
      - name: Install dependencies
        run: |
          cd frontend
          npm ci
      - name: Run tests
        run: |
          cd frontend
          npm run test:run -- --coverage
      - name: Upload coverage
        uses: codecov/codecov-action@v3
```

## Debugging Tests

### Backend Debugging

```bash
# Run specific test with verbose output
pytest -v test_graphql_contracts.py::TestProjectMutations::test_create_project_success

# Debug with pdb
pytest --pdb test_graphql_contracts.py

# Run with debug logging
pytest --log-cli-level=DEBUG
```

### Frontend Debugging

```bash
# Run specific test file
npm test projects-list.test.tsx

# Run with debug output
DEBUG_PRINT_LIMIT=0 npm test

# Open test UI for interactive debugging
npm run test:ui
```

### Common Issues and Solutions

#### 1. MSW Handler Not Matching

- Check GraphQL operation names match exactly
- Verify request variables structure
- Use `server.listHandlers()` to debug

#### 2. Apollo Cache Issues

- Clear cache between tests: `client.cache.reset()`
- Check type policies configuration
- Verify optimistic response structure

#### 3. Async Testing Issues

- Use `waitFor()` for async operations
- Check timeout values for slow operations
- Ensure proper cleanup in `afterEach`

#### 4. Component Not Rendering

- Verify all required providers are wrapped
- Check for missing context values
- Ensure mock data matches expected structure

## Coverage Goals

### Backend Coverage

- **Target**: >90% code coverage
- **Focus**: All GraphQL resolvers and mutations
- **Exclusions**: Django admin, migrations, settings

### Frontend Coverage

- **Target**: >85% code coverage
- **Focus**: User interaction flows and business logic
- **Exclusions**: Configuration files, type definitions

## Maintenance

### Updating Tests

1. **New Features**: Add corresponding test coverage
2. **API Changes**: Update contract tests first
3. **UI Changes**: Update interaction tests
4. **Mock Data**: Keep in sync with real API responses

### Performance Monitoring

- Monitor test execution time
- Optimize slow tests with better mocking
- Use `test.concurrent()` for independent tests
- Consider test sharding for large suites

## Resources

- [Vitest Documentation](https://vitest.dev/)
- [Testing Library Best Practices](https://testing-library.com/docs/guiding-principles)
- [MSW Documentation](https://mswjs.io/)
- [pytest Documentation](https://docs.pytest.org/)
- [Apollo Client Testing](https://www.apollographql.com/docs/react/development-testing/testing/)

This testing strategy ensures comprehensive coverage of user workflows while maintaining fast, reliable, and maintainable tests that provide confidence in the application's functionality.
