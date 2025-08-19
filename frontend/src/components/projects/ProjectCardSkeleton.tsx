import React from "react";
import { ViewMode } from "../../pages/Projects";

interface ProjectCardSkeletonProps {
  viewMode: ViewMode;
}

export const ProjectCardSkeleton: React.FC<ProjectCardSkeletonProps> = ({
  viewMode,
}) => {
  if (viewMode === "list") {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-3">
                {/* Title skeleton */}
                <div className="h-6 bg-gray-300 rounded w-48 animate-pulse" />
                {/* Status badge skeleton */}
                <div className="h-5 bg-gray-300 rounded-full w-16 animate-pulse" />
              </div>
              {/* Description skeleton */}
              <div className="mt-2 space-y-2">
                <div className="h-4 bg-gray-200 rounded w-96 animate-pulse" />
                <div className="h-4 bg-gray-200 rounded w-64 animate-pulse" />
              </div>
            </div>

            <div className="flex items-center space-x-6 ml-6">
              {/* Statistics skeleton */}
              <div className="flex items-center space-x-4">
                <div className="text-center">
                  <div className="h-5 bg-gray-300 rounded w-8 animate-pulse mb-1" />
                  <div className="h-3 bg-gray-200 rounded w-10 animate-pulse" />
                </div>
                <div className="text-center">
                  <div className="h-5 bg-gray-300 rounded w-8 animate-pulse mb-1" />
                  <div className="h-3 bg-gray-200 rounded w-12 animate-pulse" />
                </div>
              </div>

              {/* Due Date skeleton */}
              <div className="text-right">
                <div className="h-4 bg-gray-300 rounded w-20 animate-pulse mb-1" />
                <div className="h-3 bg-gray-200 rounded w-16 animate-pulse" />
              </div>

              {/* Action button skeleton */}
              <div className="w-9 h-9 bg-gray-200 rounded animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      <div className="p-6">
        {/* Header skeleton */}
        <div className="flex items-start justify-between mb-3">
          <div className="h-6 bg-gray-300 rounded w-32 animate-pulse flex-1 mr-2" />
          <div className="w-7 h-7 bg-gray-200 rounded animate-pulse flex-shrink-0" />
        </div>

        {/* Status badge skeleton */}
        <div className="mb-4">
          <div className="h-5 bg-gray-300 rounded-full w-16 animate-pulse" />
        </div>

        {/* Description skeleton */}
        <div className="mb-4 space-y-2">
          <div className="h-4 bg-gray-200 rounded w-full animate-pulse" />
          <div className="h-4 bg-gray-200 rounded w-3/4 animate-pulse" />
          <div className="h-4 bg-gray-200 rounded w-1/2 animate-pulse" />
        </div>

        {/* Statistics skeleton */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <div className="h-4 bg-gray-200 rounded w-16 animate-pulse" />
            <div className="h-4 bg-gray-300 rounded w-8 animate-pulse" />
          </div>
          {/* Progress bar skeleton */}
          <div className="w-full bg-gray-200 rounded-full h-2 animate-pulse" />
          <div className="flex items-center justify-between mt-1">
            <div className="h-3 bg-gray-200 rounded w-20 animate-pulse" />
            <div className="h-3 bg-gray-200 rounded w-16 animate-pulse" />
          </div>
        </div>

        {/* Due Date skeleton */}
        <div className="border-t border-gray-100 pt-4">
          <div className="flex items-center justify-between">
            <div className="h-4 bg-gray-200 rounded w-16 animate-pulse" />
            <div className="text-right">
              <div className="h-4 bg-gray-300 rounded w-20 animate-pulse mb-1" />
              <div className="h-3 bg-gray-200 rounded w-16 animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
