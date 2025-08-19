import React from "react";

interface SkeletonProps {
  className?: string;
  height?: string;
  width?: string;
  rounded?: "sm" | "md" | "lg" | "full";
  animate?: boolean;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  className = "",
  height = "h-4",
  width = "w-full",
  rounded = "md",
  animate = true,
}) => {
  const roundedClasses = {
    sm: "rounded-sm",
    md: "rounded",
    lg: "rounded-lg",
    full: "rounded-full",
  };

  return (
    <div
      className={`bg-gray-200 ${height} ${width} ${roundedClasses[rounded]} ${
        animate ? "animate-pulse" : ""
      } ${className}`}
      role="presentation"
      aria-label="Loading content"
    />
  );
};

// Task Card Skeleton
export const TaskCardSkeleton: React.FC = () => (
  <div className="bg-white rounded-lg border border-gray-200 p-4 animate-pulse">
    <div className="space-y-3">
      {/* Header with title and status */}
      <div className="flex items-start justify-between">
        <Skeleton height="h-5" width="w-3/4" />
        <Skeleton height="h-6" width="w-16" rounded="full" />
      </div>

      {/* Description */}
      <div className="space-y-2">
        <Skeleton height="h-3" width="w-full" />
        <Skeleton height="h-3" width="w-2/3" />
      </div>

      {/* Priority and assignee */}
      <div className="flex items-center justify-between">
        <Skeleton height="h-5" width="w-12" rounded="full" />
        <Skeleton height="h-6" width="w-6" rounded="full" />
      </div>

      {/* Due date */}
      <div className="flex items-center justify-between">
        <Skeleton height="h-3" width="w-20" />
        <Skeleton height="h-8" width="w-16" />
      </div>
    </div>
  </div>
);

// Task List Skeleton
export const TaskListSkeleton: React.FC<{ count?: number }> = ({
  count = 3,
}) => (
  <div className="space-y-4">
    {Array.from({ length: count }).map((_, index) => (
      <TaskCardSkeleton key={index} />
    ))}
  </div>
);

// Task Board Column Skeleton
export const TaskBoardColumnSkeleton: React.FC = () => (
  <div className="bg-gray-50 rounded-lg p-4 min-h-96">
    <div className="space-y-4">
      {/* Column header */}
      <div className="flex items-center justify-between">
        <Skeleton height="h-6" width="w-24" />
        <Skeleton height="h-5" width="w-5" rounded="full" />
      </div>

      {/* Task cards */}
      <div className="space-y-3">
        <TaskCardSkeleton />
        <TaskCardSkeleton />
        <div className="opacity-50">
          <TaskCardSkeleton />
        </div>
      </div>
    </div>
  </div>
);

// Task Board Skeleton
export const TaskBoardSkeleton: React.FC = () => (
  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
    <TaskBoardColumnSkeleton />
    <TaskBoardColumnSkeleton />
    <TaskBoardColumnSkeleton />
  </div>
);

// Comment Skeleton
export const CommentSkeleton: React.FC = () => (
  <div className="bg-white rounded-lg border border-gray-200 p-4 animate-pulse">
    <div className="space-y-3">
      {/* Author and timestamp */}
      <div className="flex items-center space-x-3">
        <Skeleton height="h-8" width="w-8" rounded="full" />
        <div className="space-y-1">
          <Skeleton height="h-4" width="w-24" />
          <Skeleton height="h-3" width="w-16" />
        </div>
      </div>

      {/* Content */}
      <div className="space-y-2">
        <Skeleton height="h-4" width="w-full" />
        <Skeleton height="h-4" width="w-3/4" />
        <Skeleton height="h-4" width="w-1/2" />
      </div>
    </div>
  </div>
);

// Comments List Skeleton
export const CommentsListSkeleton: React.FC<{ count?: number }> = ({
  count = 3,
}) => (
  <div className="space-y-4">
    {Array.from({ length: count }).map((_, index) => (
      <CommentSkeleton key={index} />
    ))}
  </div>
);

// Task Detail Skeleton
export const TaskDetailSkeleton: React.FC = () => (
  <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden animate-pulse">
    {/* Header */}
    <div className="border-b border-gray-200 p-6">
      <div className="flex items-start justify-between">
        <div className="space-y-3 flex-1">
          <Skeleton height="h-7" width="w-3/4" />
          <div className="flex items-center space-x-3">
            <Skeleton height="h-6" width="w-16" rounded="full" />
            <Skeleton height="h-6" width="w-14" rounded="full" />
          </div>
        </div>
        <Skeleton height="h-8" width="w-8" />
      </div>
    </div>

    {/* Content */}
    <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left column - Details */}
      <div className="lg:col-span-2 space-y-6">
        {/* Description */}
        <div className="space-y-3">
          <Skeleton height="h-5" width="w-24" />
          <div className="space-y-2">
            <Skeleton height="h-4" width="w-full" />
            <Skeleton height="h-4" width="w-5/6" />
            <Skeleton height="h-4" width="w-3/4" />
          </div>
        </div>

        {/* Comments section */}
        <div className="space-y-4">
          <Skeleton height="h-5" width="w-20" />
          <CommentsListSkeleton count={2} />
        </div>
      </div>

      {/* Right column - Metadata */}
      <div className="space-y-6">
        <div className="space-y-4">
          <Skeleton height="h-5" width="w-16" />
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <Skeleton height="h-4" width="w-16" />
              <Skeleton height="h-4" width="w-20" />
            </div>
            <div className="flex justify-between items-center">
              <Skeleton height="h-4" width="w-12" />
              <Skeleton height="h-6" width="w-6" rounded="full" />
            </div>
            <div className="flex justify-between items-center">
              <Skeleton height="h-4" width="w-16" />
              <Skeleton height="h-4" width="w-24" />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

// Form Skeleton
export const FormSkeleton: React.FC = () => (
  <div className="bg-white rounded-lg shadow-xl max-w-lg w-full animate-pulse">
    <div className="p-6 border-b border-gray-200">
      <Skeleton height="h-6" width="w-48" />
    </div>

    <div className="p-6 space-y-6">
      {/* Form fields */}
      <div className="space-y-2">
        <Skeleton height="h-4" width="w-24" />
        <Skeleton height="h-10" width="w-full" />
      </div>

      <div className="space-y-2">
        <Skeleton height="h-4" width="w-20" />
        <Skeleton height="h-20" width="w-full" />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Skeleton height="h-4" width="w-16" />
          <Skeleton height="h-10" width="w-full" />
        </div>
        <div className="space-y-2">
          <Skeleton height="h-4" width="w-20" />
          <Skeleton height="h-10" width="w-full" />
        </div>
      </div>
    </div>

    <div className="p-6 border-t border-gray-200 flex justify-end space-x-3">
      <Skeleton height="h-10" width="w-20" />
      <Skeleton height="h-10" width="w-28" />
    </div>
  </div>
);

// Page Loading Skeleton
export const PageSkeleton: React.FC = () => (
  <div className="space-y-6 animate-pulse">
    {/* Header */}
    <div className="flex items-center justify-between">
      <Skeleton height="h-8" width="w-48" />
      <Skeleton height="h-10" width="w-32" />
    </div>

    {/* Filters */}
    <div className="flex items-center space-x-4">
      <Skeleton height="h-10" width="w-32" />
      <Skeleton height="h-10" width="w-40" />
      <Skeleton height="h-10" width="w-28" />
    </div>

    {/* Content grid */}
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="bg-white rounded-lg border border-gray-200 p-6"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Skeleton height="h-6" width="w-3/4" />
              <Skeleton height="h-6" width="w-6" />
            </div>
            <Skeleton height="h-5" width="w-16" rounded="full" />
            <div className="space-y-2">
              <Skeleton height="h-4" width="w-full" />
              <Skeleton height="h-4" width="w-2/3" />
            </div>
            <div className="space-y-2">
              <Skeleton height="h-3" width="w-20" />
              <Skeleton height="h-2" width="w-full" />
            </div>
            <div className="flex justify-between items-center">
              <Skeleton height="h-4" width="w-24" />
              <Skeleton height="h-4" width="w-20" />
            </div>
          </div>
        </div>
      ))}
    </div>
  </div>
);
