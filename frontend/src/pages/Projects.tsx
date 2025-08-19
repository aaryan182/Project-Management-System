import React, { useState, useMemo } from "react";
import { useQuery } from "@apollo/client";
import { GET_PROJECTS } from "../graphql/queries";
import { Project, ProjectStatus } from "../types/graphql";
import { useOrganization } from "../contexts/OrganizationContext";
import { Loading } from "../components/ui/Loading";
import { Error } from "../components/ui/Error";
import { ProjectCard } from "../components/projects/ProjectCard";
import { ProjectForm } from "../components/projects/ProjectForm";
import { ProjectFilters } from "../components/projects/ProjectFilters";
import { ProjectsEmpty } from "../components/projects/ProjectsEmpty";
import { ProjectCardSkeleton } from "../components/projects/ProjectCardSkeleton";

export type ViewMode = "grid" | "list";
export type SortOption =
  | "dueDate_asc"
  | "dueDate_desc"
  | "name_asc"
  | "name_desc"
  | "created_desc";

interface ProjectsQueryData {
  projects: {
    edges: Array<{
      node: Project;
      cursor: string;
    }>;
    pageInfo: {
      hasNextPage: boolean;
      hasPreviousPage: boolean;
      startCursor?: string;
      endCursor?: string;
    };
  };
}

const Projects: React.FC = () => {
  const { orgSlug } = useOrganization();
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | "ALL">(
    "ALL"
  );
  const [sortBy, setSortBy] = useState<SortOption>("created_desc");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);

  const { data, loading, error, refetch } = useQuery<ProjectsQueryData>(
    GET_PROJECTS,
    {
      variables: {
        first: 50,
        status: statusFilter === "ALL" ? undefined : statusFilter,
      },
      skip: !orgSlug,
      errorPolicy: "partial",
      notifyOnNetworkStatusChange: true,
    }
  );

  // Sort and filter projects
  const sortedProjects = useMemo(() => {
    if (!data?.projects?.edges) return [];

    const projects = data.projects.edges.map((edge) => edge.node);

    return [...projects].sort((a, b) => {
      switch (sortBy) {
        case "dueDate_asc":
          if (!a.endDate && !b.endDate) return 0;
          if (!a.endDate) return 1;
          if (!b.endDate) return -1;
          return new Date(a.endDate).getTime() - new Date(b.endDate).getTime();
        case "dueDate_desc":
          if (!a.endDate && !b.endDate) return 0;
          if (!a.endDate) return 1;
          if (!b.endDate) return -1;
          return new Date(b.endDate).getTime() - new Date(a.endDate).getTime();
        case "name_asc":
          return a.name.localeCompare(b.name);
        case "name_desc":
          return b.name.localeCompare(a.name);
        case "created_desc":
        default:
          return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
      }
    });
  }, [data?.projects?.edges, sortBy]);

  const handleCreateProject = () => {
    setShowCreateForm(true);
    setEditingProject(null);
  };

  const handleEditProject = (project: Project) => {
    setEditingProject(project);
    setShowCreateForm(true);
  };

  const handleFormClose = () => {
    setShowCreateForm(false);
    setEditingProject(null);
  };

  const handleFormSuccess = () => {
    handleFormClose();
    refetch();
  };

  // Show organization selection if no org slug
  if (!orgSlug) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Organization Required
          </h2>
          <p className="text-gray-600">
            Please select an organization to view projects.
          </p>
        </div>
      </div>
    );
  }

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <div className="h-8 bg-gray-300 rounded w-48 mb-4 animate-pulse"></div>
            <div className="h-4 bg-gray-300 rounded w-96 animate-pulse"></div>
          </div>

          <div className="mb-6">
            <div className="flex items-center justify-between">
              <div className="h-10 bg-gray-300 rounded w-64 animate-pulse"></div>
              <div className="flex space-x-4">
                <div className="h-10 bg-gray-300 rounded w-32 animate-pulse"></div>
                <div className="h-10 bg-gray-300 rounded w-32 animate-pulse"></div>
              </div>
            </div>
          </div>

          <div
            className={
              viewMode === "grid"
                ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
                : "space-y-4"
            }
          >
            {Array.from({ length: 8 }).map((_, index) => (
              <ProjectCardSkeleton key={index} viewMode={viewMode} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Error
          title="Failed to load projects"
          message={error.message}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  // Empty state
  if (!sortedProjects.length) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900">Projects</h1>
            <p className="mt-2 text-gray-600">
              Manage and track your organization's projects
            </p>
          </div>

          <ProjectsEmpty onCreateProject={handleCreateProject} />
        </div>

        {showCreateForm && (
          <ProjectForm
            project={editingProject}
            onClose={handleFormClose}
            onSuccess={handleFormSuccess}
          />
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Projects</h1>
              <p className="mt-2 text-gray-600">
                {sortedProjects.length} project
                {sortedProjects.length !== 1 ? "s" : ""}
              </p>
            </div>
            <button
              onClick={handleCreateProject}
              className="btn-primary flex items-center space-x-2"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              <span>New Project</span>
            </button>
          </div>
        </div>

        {/* Filters and View Controls */}
        <div className="mb-6">
          <ProjectFilters
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            sortBy={sortBy}
            onSortChange={setSortBy}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            projectCount={sortedProjects.length}
          />
        </div>

        {/* Projects Grid/List */}
        <div
          className={
            viewMode === "grid"
              ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
              : "space-y-4"
          }
        >
          {sortedProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              viewMode={viewMode}
              onEdit={handleEditProject}
            />
          ))}
        </div>
      </div>

      {/* Create/Edit Form Modal */}
      {showCreateForm && (
        <ProjectForm
          project={editingProject}
          onClose={handleFormClose}
          onSuccess={handleFormSuccess}
        />
      )}
    </div>
  );
};

export default Projects;
