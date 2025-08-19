import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { ApolloProvider } from "@apollo/client";
import { apolloClient } from "./lib/apollo-client";
import {
  OrganizationProvider,
  useOrganization,
} from "./contexts/OrganizationContext";
import { ToastProvider } from "./components/providers/ToastProvider";
import { OrganizationSetup } from "./components/OrganizationSetup";
import Projects from "./pages/Projects";
import ProjectDetail from "./pages/ProjectDetail";

// Demo component to show the setup is working
const DemoComponent: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Project Management System
          </h1>
          <p className="text-lg text-gray-600">
            React 18 + Vite + TypeScript + Apollo Client + Tailwind CSS
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {/* Feature Cards */}
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Apollo Client
            </h3>
            <p className="text-gray-600 text-sm mb-4">
              Configured with organization-aware headers, error handling, and
              cache policies.
            </p>
            <div className="flex items-center text-green-600 text-sm">
              <svg
                className="w-4 h-4 mr-2"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
              Ready
            </div>
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Organization Context
            </h3>
            <p className="text-gray-600 text-sm mb-4">
              Multi-tenant support with X-Org-Slug header management.
            </p>
            <div className="flex items-center text-green-600 text-sm">
              <svg
                className="w-4 h-4 mr-2"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
              Ready
            </div>
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              UI Components
            </h3>
            <p className="text-gray-600 text-sm mb-4">
              Loading, Error, and Toast components with Tailwind styling.
            </p>
            <div className="flex items-center text-green-600 text-sm">
              <svg
                className="w-4 h-4 mr-2"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
              Ready
            </div>
          </div>
        </div>

        {/* Demo Components */}
        <div className="space-y-8">
          <div className="card">
            <h2 className="text-xl font-bold text-gray-900 mb-4">
              Component Demo
            </h2>

            <div className="space-y-6">
              {/* Loading Demo */}
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-2">
                  Loading Component
                </h3>
                <Loading size="md" text="Loading projects..." />
              </div>

              {/* Error Demo */}
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-2">
                  Error Component
                </h3>
                <Error
                  title="Demo Error"
                  message="This is a demo error message"
                  onRetry={() => console.log("Retry clicked")}
                />
              </div>

              {/* Button Demo */}
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-2">
                  Button Styles
                </h3>
                <div className="flex space-x-4">
                  <button className="btn-primary">Primary Button</button>
                  <button className="btn-secondary">Secondary Button</button>
                </div>
              </div>
            </div>
          </div>

          {/* Setup Information */}
          <div className="card bg-blue-50 border-blue-200">
            <h2 className="text-xl font-bold text-blue-900 mb-4">Next Steps</h2>
            <div className="space-y-2 text-blue-800">
              <p>
                • Add your GraphQL endpoint URL to <code>.env</code> file as{" "}
                <code>VITE_GRAPHQL_ENDPOINT</code>
              </p>
              <p>
                • Import and use GraphQL queries with the configured Apollo
                Client
              </p>
              <p>
                • Set organization context using the{" "}
                <code>useOrganization</code> hook
              </p>
              <p>
                • Build your application components using the provided UI
                primitives
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const AppContent: React.FC = () => {
  const { orgSlug } = useOrganization();

  if (!orgSlug) {
    return <OrganizationSetup />;
  }

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/projects" replace />} />
      <Route path="/projects" element={<Projects />} />
      <Route path="/projects/:projectId" element={<ProjectDetail />} />
    </Routes>
  );
};

const App: React.FC = () => {
  return (
    <ApolloProvider client={apolloClient}>
      <OrganizationProvider>
        <ToastProvider>
          <Router>
            <AppContent />
          </Router>
        </ToastProvider>
      </OrganizationProvider>
    </ApolloProvider>
  );
};

export default App;
