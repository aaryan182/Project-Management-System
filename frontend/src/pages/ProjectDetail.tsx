import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@apollo/client";
import { GET_PROJECT, GET_TASKS } from "../graphql/queries";
import { Project, Task, TaskStatus } from "../types/graphql";
import { useOrganization } from "../contexts/OrganizationContext";
import { Loading } from "../components/ui/Loading";
import { Error } from "../components/ui/Error";
import { TaskBoard } from "../components/tasks/TaskBoard";
import { TaskFilters } from "../components/tasks/TaskFilters";
import { TaskForm } from "../components/tasks/TaskForm";
import { TaskDetail } from "../components/tasks/TaskDetail";

interface ProjectQueryData {
  project: Project;
}

interface TasksQueryData {
  tasks: {
    edges: Array<{
      node: Task;
      cursor: string;
    }>;
    pageInfo: {
      hasNextPage: boolean;
      hasPreviousPage: boolean;
      startCursor?: string;
      endCursor?: string;
    };
    totalCount: number;
  };
}

export type TaskViewMode = "list" | "board";

const ProjectDetail: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { orgSlug } = useOrganization();

  const [viewMode, setViewMode] = useState<TaskViewMode>("board");
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "ALL">("ALL");
  const [assigneeFilter, setAssigneeFilter] = useState<string>("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  // Fetch project details
  const {
    data: projectData,
    loading: projectLoading,
    error: projectError,
    refetch: refetchProject,
  } = useQuery<ProjectQueryData>(GET_PROJECT, {
    variables: { id: projectId },
    skip: !orgSlug || !projectId,
    errorPolicy: "partial",
  });

  // Fetch tasks for this project
  const {
    data: tasksData,
    loading: tasksLoading,
    error: tasksError,
    refetch: refetchTasks,
  } = useQuery<TasksQueryData>(GET_TASKS, {
    variables: {
      first: 100,
      projectId: projectId,
      status: statusFilter === "ALL" ? undefined : statusFilter,
    },
    skip: !orgSlug || !projectId,
    errorPolicy: "partial",
    notifyOnNetworkStatusChange: true,
  });

  const handleCreateTask = () => {
    setShowCreateForm(true);
    setEditingTask(null);
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setShowCreateForm(true);
  };

  const handleFormClose = () => {
    setShowCreateForm(false);
    setEditingTask(null);
  };

  const handleViewTaskDetails = (taskId: string) => {
    setSelectedTaskId(taskId);
  };

  const handleCloseTaskDetails = () => {
    setSelectedTaskId(null);
  };

  const handleFormSuccess = () => {
    handleFormClose();
    refetchTasks();
    refetchProject(); // Refresh project stats
  };

  const handleBackToProjects = () => {
    navigate("/projects");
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
  if (projectLoading || tasksLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-300 rounded w-64 mb-4"></div>
            <div className="h-4 bg-gray-300 rounded w-96 mb-8"></div>
            <div className="h-64 bg-gray-300 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (projectError || tasksError) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Error
          title="Failed to load project"
          message={
            projectError?.message || tasksError?.message || "Unknown error"
          }
          onRetry={() => {
            refetchProject();
            refetchTasks();
          }}
        />
      </div>
    );
  }

  if (!projectData?.project) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Project Not Found
          </h2>
          <p className="text-gray-600 mb-6">
            The project you're looking for doesn't exist or you don't have
            access to it.
          </p>
          <button onClick={handleBackToProjects} className="btn-primary">
            Back to Projects
          </button>
        </div>
      </div>
    );
  }

  const project = projectData.project;
  const tasks = tasksData?.tasks?.edges?.map((edge) => edge.node) || [];

  // Filter tasks by assignee ID if specified
  const filteredTasks = assigneeFilter
    ? tasks.filter((task) => task.assignee?.id === assigneeFilter)
    : tasks;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={handleBackToProjects}
                className="flex items-center text-gray-500 hover:text-gray-700 transition-colors"
              >
                <svg
                  className="w-5 h-5 mr-2"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 19l-7-7 7-7"
                  />
                </svg>
                Back to Projects
              </button>
            </div>
            <button
              onClick={handleCreateTask}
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
              <span>New Task</span>
            </button>
          </div>

          <div className="mt-4">
            <h1 className="text-3xl font-bold text-gray-900">{project.name}</h1>
            {project.description && (
              <p className="mt-2 text-gray-600">{project.description}</p>
            )}
            <div className="mt-4 flex items-center space-x-6 text-sm text-gray-500">
              <span>
                {filteredTasks.length} task
                {filteredTasks.length !== 1 ? "s" : ""}
              </span>
              <span>
                {project.statistics?.completionRate?.toFixed(0) || 0}% complete
              </span>
            </div>
          </div>
        </div>

        {/* Filters and View Controls */}
        <div className="mb-6">
          <TaskFilters
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            assigneeFilter={assigneeFilter}
            onAssigneeFilterChange={setAssigneeFilter}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            taskCount={filteredTasks.length}
          />
        </div>

        {/* Tasks View */}
        <TaskBoard
          tasks={filteredTasks}
          viewMode={viewMode}
          onEditTask={handleEditTask}
          onTaskUpdate={refetchTasks}
          onViewDetails={handleViewTaskDetails}
        />
      </div>

      {/* Create/Edit Task Form Modal */}
      {showCreateForm && (
        <TaskForm
          task={editingTask}
          projectId={projectId!}
          onClose={handleFormClose}
          onSuccess={handleFormSuccess}
        />
      )}

      {/* Task Detail Panel */}
      {selectedTaskId && (
        <TaskDetail
          taskId={selectedTaskId}
          onClose={handleCloseTaskDetails}
          onEdit={(task) => {
            setSelectedTaskId(null);
            handleEditTask(task);
          }}
        />
      )}
    </div>
  );
};

export default ProjectDetail;
