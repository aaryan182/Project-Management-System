import React from "react";
import { ProjectStatus } from "../../types/graphql";
import { ViewMode, SortOption } from "../../pages/Projects";

interface ProjectFiltersProps {
  statusFilter: ProjectStatus | "ALL";
  onStatusFilterChange: (status: ProjectStatus | "ALL") => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  projectCount: number;
}

const statusOptions = [
  { value: "ALL", label: "All Projects" },
  { value: ProjectStatus.ACTIVE, label: "Active" },
  { value: ProjectStatus.COMPLETED, label: "Completed" },
  { value: ProjectStatus.ON_HOLD, label: "On Hold" },
];

const sortOptions = [
  { value: "created_desc", label: "Recently Created" },
  { value: "name_asc", label: "Name (A-Z)" },
  { value: "name_desc", label: "Name (Z-A)" },
  { value: "dueDate_asc", label: "Due Date (Earliest)" },
  { value: "dueDate_desc", label: "Due Date (Latest)" },
];

export const ProjectFilters: React.FC<ProjectFiltersProps> = ({
  statusFilter,
  onStatusFilterChange,
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
  projectCount,
}) => {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
        {/* Left side - Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
          {/* Status Filter */}
          <div className="flex items-center space-x-2">
            <label
              htmlFor="status-filter"
              className="text-sm font-medium text-gray-700 whitespace-nowrap"
            >
              Status:
            </label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(e) =>
                onStatusFilterChange(e.target.value as ProjectStatus | "ALL")
              }
              className="form-select"
            >
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Sort */}
          <div className="flex items-center space-x-2">
            <label
              htmlFor="sort-by"
              className="text-sm font-medium text-gray-700 whitespace-nowrap"
            >
              Sort by:
            </label>
            <select
              id="sort-by"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              className="form-select"
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Project Count */}
          <div className="text-sm text-gray-500 whitespace-nowrap">
            {projectCount} project{projectCount !== 1 ? "s" : ""}
          </div>
        </div>

        {/* Right side - View Mode */}
        <div className="flex items-center space-x-2">
          <span className="text-sm font-medium text-gray-700">View:</span>
          <div className="flex rounded-md shadow-sm" role="group">
            <button
              type="button"
              onClick={() => onViewModeChange("grid")}
              className={`inline-flex items-center px-3 py-2 text-sm font-medium border border-gray-300 ${
                viewMode === "grid"
                  ? "bg-blue-50 text-blue-700 border-blue-300 z-10"
                  : "bg-white text-gray-700 hover:bg-gray-50"
              } rounded-l-md focus:z-10 focus:ring-2 focus:ring-blue-500 focus:border-blue-500`}
              title="Grid view"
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
                  d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
                />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange("list")}
              className={`inline-flex items-center px-3 py-2 text-sm font-medium border border-gray-300 ${
                viewMode === "list"
                  ? "bg-blue-50 text-blue-700 border-blue-300 z-10"
                  : "bg-white text-gray-700 hover:bg-gray-50"
              } rounded-r-md -ml-px focus:z-10 focus:ring-2 focus:ring-blue-500 focus:border-blue-500`}
              title="List view"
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
                  d="M4 6h16M4 10h16M4 14h16M4 18h16"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
