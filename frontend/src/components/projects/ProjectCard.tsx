import React from "react";
import { useNavigate } from "react-router-dom";
import { Project, ProjectStatus } from "../../types/graphql";
import { ViewMode } from "../../pages/Projects";

interface ProjectCardProps {
  project: Project;
  viewMode: ViewMode;
  onEdit: (project: Project) => void;
}

const statusColors = {
  [ProjectStatus.ACTIVE]: "bg-green-100 text-green-800",
  [ProjectStatus.COMPLETED]: "bg-blue-100 text-blue-800",
  [ProjectStatus.ON_HOLD]: "bg-yellow-100 text-yellow-800",
};

const statusLabels = {
  [ProjectStatus.ACTIVE]: "Active",
  [ProjectStatus.COMPLETED]: "Completed",
  [ProjectStatus.ON_HOLD]: "On Hold",
};

const formatDate = (dateString?: string) => {
  if (!dateString) return null;
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const getDaysUntilDue = (endDate?: string) => {
  if (!endDate) return null;
  const now = new Date();
  const due = new Date(endDate);
  const diffTime = due.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
};

export const ProjectCard: React.FC<ProjectCardProps> = ({
  project,
  viewMode,
  onEdit,
}) => {
  const navigate = useNavigate();
  const daysUntilDue = getDaysUntilDue(project.endDate);
  const isOverdue = daysUntilDue !== null && daysUntilDue < 0;
  const isDueSoon =
    daysUntilDue !== null && daysUntilDue <= 7 && daysUntilDue >= 0;

  const handleCardClick = () => {
    navigate(`/projects/${project.id}`);
  };

  if (viewMode === "list") {
    return (
      <div
        className="bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow cursor-pointer"
        onClick={handleCardClick}
      >
        <div className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-3">
                <h3 className="text-lg font-semibold text-gray-900 truncate">
                  {project.name}
                </h3>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    statusColors[project.status]
                  }`}
                >
                  {statusLabels[project.status]}
                </span>
              </div>
              {project.description && (
                <p className="mt-1 text-sm text-gray-600 line-clamp-2">
                  {project.description}
                </p>
              )}
            </div>

            <div className="flex items-center space-x-6 ml-6">
              {/* Statistics */}
              <div className="flex items-center space-x-4 text-sm">
                <div className="text-center">
                  <div className="font-semibold text-gray-900">
                    {project.statistics?.taskCount || 0}
                  </div>
                  <div className="text-gray-500">Tasks</div>
                </div>
                <div className="text-center">
                  <div className="font-semibold text-gray-900">
                    {project.statistics?.completionRate?.toFixed(0) || 0}%
                  </div>
                  <div className="text-gray-500">Complete</div>
                </div>
              </div>

              {/* Due Date */}
              <div className="text-sm text-right">
                {project.endDate ? (
                  <div>
                    <div
                      className={`font-medium ${
                        isOverdue
                          ? "text-red-600"
                          : isDueSoon
                          ? "text-yellow-600"
                          : "text-gray-900"
                      }`}
                    >
                      {formatDate(project.endDate)}
                    </div>
                    <div
                      className={`text-xs ${
                        isOverdue
                          ? "text-red-500"
                          : isDueSoon
                          ? "text-yellow-500"
                          : "text-gray-500"
                      }`}
                    >
                      {isOverdue
                        ? `${Math.abs(daysUntilDue!)} days overdue`
                        : isDueSoon
                        ? `${daysUntilDue} days left`
                        : daysUntilDue !== null
                        ? `${daysUntilDue} days left`
                        : ""}
                    </div>
                  </div>
                ) : (
                  <div className="text-gray-500">No due date</div>
                )}
              </div>

              {/* Actions */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(project);
                }}
                className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
                title="Edit project"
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
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-shadow cursor-pointer"
      onClick={handleCardClick}
    >
      <div className="p-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <h3 className="text-lg font-semibold text-gray-900 line-clamp-2 flex-1 mr-2">
            {project.name}
          </h3>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit(project);
            }}
            className="p-1.5 text-gray-400 hover:text-gray-600 transition-colors flex-shrink-0"
            title="Edit project"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
              />
            </svg>
          </button>
        </div>

        {/* Status */}
        <div className="mb-4">
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
              statusColors[project.status]
            }`}
          >
            {statusLabels[project.status]}
          </span>
        </div>

        {/* Description */}
        {project.description && (
          <p className="text-sm text-gray-600 mb-4 line-clamp-3">
            {project.description}
          </p>
        )}

        {/* Statistics */}
        <div className="mb-4">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-gray-500">Progress</span>
            <span className="font-medium text-gray-900">
              {project.statistics?.completionRate?.toFixed(0) || 0}%
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${project.statistics?.completionRate || 0}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-gray-500 mt-1">
            <span>{project.statistics?.completedTasks || 0} completed</span>
            <span>{project.statistics?.taskCount || 0} total tasks</span>
          </div>
        </div>

        {/* Due Date */}
        <div className="border-t border-gray-100 pt-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-500">Due date</span>
            {project.endDate ? (
              <div className="text-right">
                <div
                  className={`font-medium ${
                    isOverdue
                      ? "text-red-600"
                      : isDueSoon
                      ? "text-yellow-600"
                      : "text-gray-900"
                  }`}
                >
                  {formatDate(project.endDate)}
                </div>
                {daysUntilDue !== null && (
                  <div
                    className={`text-xs ${
                      isOverdue
                        ? "text-red-500"
                        : isDueSoon
                        ? "text-yellow-500"
                        : "text-gray-500"
                    }`}
                  >
                    {isOverdue
                      ? `${Math.abs(daysUntilDue)} days overdue`
                      : isDueSoon
                      ? `${daysUntilDue} days left`
                      : `${daysUntilDue} days left`}
                  </div>
                )}
              </div>
            ) : (
              <span className="text-gray-500">Not set</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
