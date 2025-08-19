# Project Management Frontend

A modern React frontend for the Project Management System, built with React 18, Vite, TypeScript, Apollo Client, and Tailwind CSS.

## 🚀 Features

- **React 18** with TypeScript for type-safe development
- **Vite** for fast development and optimized builds
- **Apollo Client** for GraphQL with:
  - Organization-aware headers (X-Org-Slug)
  - Comprehensive error handling
  - Cache type policies with cursor pagination
  - Optimistic updates support
- **Tailwind CSS** for responsive, utility-first styling
- **Multi-tenant Organization Context** for seamless org switching
- **Global Toast Notifications** with react-hot-toast
- **Reusable UI Components** (Loading, Error, etc.)

## 📁 Project Structure

```
src/
├── components/
│   ├── providers/
│   │   └── ToastProvider.tsx      # Global toast notifications
│   └── ui/
│       ├── Loading.tsx            # Loading states and skeletons
│       └── Error.tsx              # Error handling components
├── contexts/
│   └── OrganizationContext.tsx    # Multi-tenant organization context
├── graphql/
│   ├── queries.ts                 # GraphQL query definitions
│   └── mutations.ts               # GraphQL mutation definitions
├── lib/
│   └── apollo-client.ts           # Apollo Client configuration
├── types/
│   └── graphql.ts                 # TypeScript types for GraphQL
├── App.tsx                        # Main application component
├── main.tsx                       # Application entry point
└── index.css                      # Tailwind CSS imports and custom styles
```

## 🛠️ Setup

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Environment configuration:**
   Copy `env.example` to `.env` and configure:

   ```bash
   cp env.example .env
   ```

   Key environment variables:

   ```env
   VITE_GRAPHQL_ENDPOINT=http://localhost:8000/graphql/
   ```

3. **Start development server:**
   ```bash
   npm run dev
   ```

## 🔧 Apollo Client Configuration

The Apollo Client is pre-configured with:

### Organization-Aware Headers

Automatically includes `X-Org-Slug` header from the organization context:

```typescript
const { orgSlug } = useOrganization();
// Header automatically added to all GraphQL requests
```

### Error Handling

Comprehensive error handling for:

- **UNAUTHORIZED**: Missing organization header
- **NOT_FOUND**: Invalid organization or resources
- **FORBIDDEN**: Access denied
- **VALIDATION_ERROR**: Input validation failures
- **Network errors**: Connection issues

### Cache Type Policies

Optimized caching for:

- **Cursor pagination** for Projects, Tasks, and TaskComments
- **Organization scoping** to prevent data leakage
- **Automatic cache updates** on mutations

## 🏢 Organization Context

### Usage

```typescript
import { useOrganization, useOrgSlug } from "@/contexts/OrganizationContext";

function MyComponent() {
  const { currentOrganization, setCurrentOrganization } = useOrganization();
  const orgSlug = useOrgSlug(); // For Apollo Client headers

  // Switch organization
  const switchOrg = (org: Organization) => {
    setCurrentOrganization(org);
    // Apollo Client automatically clears cache and updates headers
  };
}
```

### Features

- **Persistent storage** in localStorage
- **Automatic header management** for GraphQL requests
- **Cache isolation** between organizations
- **Type-safe organization data**

## 🎨 UI Components

### Loading Components

```typescript
import { Loading, CardLoading, ButtonLoading } from '@/components/ui/Loading';

// Full page loading
<Loading fullScreen text="Loading application..." />

// Inline loading
<Loading size="md" text="Loading projects..." />

// Card skeleton
<CardLoading />

// Button loading state
<ButtonLoading />
```

### Error Components

```typescript
import { Error, InlineError, CardError } from '@/components/ui/Error';

// Full page error
<Error
  title="Something went wrong"
  error={apolloError}
  onRetry={() => refetch()}
  fullScreen
/>

// Inline error
<InlineError message="Invalid input" />

// Card error
<CardError onRetry={() => refetch()} />
```

### Toast Notifications

```typescript
import toast from "react-hot-toast";

// Success notification
toast.success("Project created successfully!");

// Error notification
toast.error("Failed to create project");

// Loading notification
const loadingToast = toast.loading("Creating project...");
toast.dismiss(loadingToast);
```

## 📊 GraphQL Integration

### Queries

```typescript
import { useQuery } from "@apollo/client";
import { GET_PROJECTS } from "@/graphql/queries";

function ProjectList() {
  const { data, loading, error, fetchMore } = useQuery(GET_PROJECTS, {
    variables: { first: 20 },
  });

  // Cursor pagination
  const loadMore = () => {
    fetchMore({
      variables: {
        after: data.projects.pageInfo.endCursor,
      },
    });
  };
}
```

### Mutations

```typescript
import { useMutation } from "@apollo/client";
import { CREATE_PROJECT } from "@/graphql/mutations";

function CreateProjectForm() {
  const [createProject, { loading, error }] = useMutation(CREATE_PROJECT, {
    onCompleted: (data) => {
      if (data.createProject.success) {
        toast.success("Project created!");
      }
    },
    onError: (error) => {
      // Error handling is automatic via Apollo error link
    },
  });
}
```

## 🎯 Tailwind CSS

### Custom Utility Classes

```css
/* Button styles */
.btn-primary    /* Primary button with hover states */
/* Primary button with hover states */
.btn-secondary  /* Secondary button with hover states */

/* Layout */
.card          /* Card component with shadow and border */
.input-field; /* Form input with focus states */
```

### Color Palette

- **Primary**: Blue-based palette (primary-50 to primary-700)
- **Gray**: Comprehensive gray scale (gray-50 to gray-900)
- **Semantic**: Success (green), Error (red), Warning (yellow)

## 🔄 Development Workflow

1. **Organization Setup**: Set organization context
2. **GraphQL Operations**: Use typed queries/mutations
3. **Error Handling**: Automatic via Apollo error link
4. **UI Components**: Use provided Loading/Error components
5. **Styling**: Tailwind utilities with custom components

## 🚀 Next Steps

1. **Add routing** with React Router for navigation
2. **Implement authentication** with JWT tokens
3. **Create feature components** (ProjectList, TaskBoard, etc.)
4. **Add form handling** with React Hook Form
5. **Implement real-time updates** with GraphQL subscriptions

## 📝 Environment Variables

| Variable                | Description             | Default                          |
| ----------------------- | ----------------------- | -------------------------------- |
| `VITE_GRAPHQL_ENDPOINT` | GraphQL API endpoint    | `http://localhost:8000/graphql/` |
| `VITE_NODE_ENV`         | Development environment | `development`                    |

## 🧪 Testing

The setup includes testing configurations for:

- **Unit tests** with Vitest
- **Component tests** with React Testing Library
- **E2E tests** with Playwright (optional)

Run tests:

```bash
npm run test        # Unit tests
npm run test:ui     # Test UI
npm run test:e2e    # E2E tests
```
