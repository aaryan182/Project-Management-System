import React from "react";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  secondaryAction,
  className = "",
}) => {
  return (
    <div className={`text-center py-12 ${className}`}>
      {icon && (
        <div className="mx-auto w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-6">
          {icon}
        </div>
      )}

      <h3 className="text-xl font-semibold text-gray-900 mb-2">{title}</h3>

      <p className="text-gray-600 mb-8 max-w-md mx-auto">{description}</p>

      {action && (
        <div className="space-y-4">
          <button
            onClick={action.onClick}
            className="btn-primary inline-flex items-center space-x-2 transition-all duration-200 hover:scale-105 focus:scale-105"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4v16m8-8H4"
              />
            </svg>
            <span>{action.label}</span>
          </button>

          {secondaryAction && (
            <div>
              <button
                onClick={secondaryAction.onClick}
                className="text-sm text-blue-600 hover:text-blue-700 transition-colors duration-200"
              >
                {secondaryAction.label}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Projects Empty State
export const ProjectsEmptyState: React.FC<{ onCreateProject: () => void }> = ({
  onCreateProject,
}) => {
  const projectIcon = (
    <svg
      className="w-12 h-12 text-gray-400"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
      />
    </svg>
  );

  return (
    <>
      <EmptyState
        icon={projectIcon}
        title="No projects yet"
        description="Get started by creating your first project. Organize your work, track progress, and collaborate with your team."
        action={{
          label: "Create Your First Project",
          onClick: onCreateProject,
        }}
      />

      {/* Feature highlights */}
      <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
        <div className="text-center">
          <div className="mx-auto w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
            <svg
              className="w-6 h-6 text-blue-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
              />
            </svg>
          </div>
          <h4 className="text-lg font-medium text-gray-900 mb-2">
            Organize Tasks
          </h4>
          <p className="text-gray-600 text-sm">
            Break down your work into manageable tasks and track their progress
          </p>
        </div>

        <div className="text-center">
          <div className="mx-auto w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
            <svg
              className="w-6 h-6 text-green-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
              />
            </svg>
          </div>
          <h4 className="text-lg font-medium text-gray-900 mb-2">
            Track Progress
          </h4>
          <p className="text-gray-600 text-sm">
            Monitor completion rates and stay on top of deadlines
          </p>
        </div>

        <div className="text-center">
          <div className="mx-auto w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
            <svg
              className="w-6 h-6 text-purple-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
          </div>
          <h4 className="text-lg font-medium text-gray-900 mb-2">
            Collaborate
          </h4>
          <p className="text-gray-600 text-sm">
            Assign tasks to team members and work together effectively
          </p>
        </div>
      </div>
    </>
  );
};

// Tasks Empty State
export const TasksEmptyState: React.FC<{ onCreateTask: () => void }> = ({
  onCreateTask,
}) => {
  const taskIcon = (
    <svg
      className="w-12 h-12 text-gray-400"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 8l2 2 4-4"
      />
    </svg>
  );

  return (
    <EmptyState
      icon={taskIcon}
      title="No tasks yet"
      description="Start organizing your project by creating tasks. Break down your work into manageable pieces and track progress."
      action={{
        label: "Create First Task",
        onClick: onCreateTask,
      }}
    />
  );
};

// Comments Empty State
export const CommentsEmptyState: React.FC<{ onAddComment?: () => void }> = ({
  onAddComment,
}) => {
  const commentIcon = (
    <svg
      className="w-12 h-12 text-gray-400"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
      />
    </svg>
  );

  return (
    <EmptyState
      icon={commentIcon}
      title="No comments yet"
      description="Start the conversation! Add your thoughts, ask questions, or provide updates about this task."
      action={
        onAddComment
          ? {
              label: "Add First Comment",
              onClick: onAddComment,
            }
          : undefined
      }
      className="py-8"
    />
  );
};

// Filtered Results Empty State
export const FilteredEmptyState: React.FC<{
  onClearFilters: () => void;
  entityName?: string;
}> = ({ onClearFilters, entityName = "items" }) => {
  const searchIcon = (
    <svg
      className="w-12 h-12 text-gray-400"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
      />
    </svg>
  );

  return (
    <EmptyState
      icon={searchIcon}
      title={`No ${entityName} found`}
      description={`We couldn't find any ${entityName} matching your current filters. Try adjusting your search criteria or clearing the filters.`}
      action={{
        label: "Clear Filters",
        onClick: onClearFilters,
      }}
      className="py-8"
    />
  );
};

// Organization Selection Empty State
export const OrganizationEmptyState: React.FC = () => {
  const orgIcon = (
    <svg
      className="w-12 h-12 text-gray-400"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-4m-5 0H9m0 0H5m0 0h2M7 7h10M7 11h10M7 15h10"
      />
    </svg>
  );

  return (
    <EmptyState
      icon={orgIcon}
      title="Select an organization"
      description="Choose an organization from the dropdown to view and manage projects and tasks."
      className="py-16"
    />
  );
};
