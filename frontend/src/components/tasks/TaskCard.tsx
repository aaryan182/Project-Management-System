import React, { useState } from "react";
import { useMutation } from "@apollo/client";
import { Task, TaskStatus, TaskPriority } from "../../types/graphql";
import { UPDATE_TASK } from "../../graphql/mutations";
import {
  updateTaskInCache,
  updateProjectStatisticsCache,
} from "../../lib/apollo-client";

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
  onStatusUpdate: () => void;
  onViewDetails?: (taskId: string) => void;
}

const statusColors = {
  [TaskStatus.TODO]: "bg-gray-100 text-gray-800",
  [TaskStatus.IN_PROGRESS]: "bg-blue-100 text-blue-800",
  [TaskStatus.DONE]: "bg-green-100 text-green-800",
};

const statusLabels = {
  [TaskStatus.TODO]: "To Do",
  [TaskStatus.IN_PROGRESS]: "In Progress",
  [TaskStatus.DONE]: "Done",
};

const priorityColors = {
  [TaskPriority.LOW]: "bg-green-100 text-green-800",
  [TaskPriority.MEDIUM]: "bg-yellow-100 text-yellow-800",
  [TaskPriority.HIGH]: "bg-red-100 text-red-800",
};

const priorityLabels = {
  [TaskPriority.LOW]: "Low",
  [TaskPriority.MEDIUM]: "Medium",
  [TaskPriority.HIGH]: "High",
};

const formatDate = (dateString?: string) => {
  if (!dateString) return null;
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const getDaysUntilDue = (dueDate?: string) => {
  if (!dueDate) return null;
  const now = new Date();
  const due = new Date(dueDate);
  const diffTime = due.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
};

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  onEdit,
  onStatusUpdate,
  onViewDetails,
}) => {
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [updateTask] = useMutation(UPDATE_TASK);

  const daysUntilDue = getDaysUntilDue(task.dueDate);
  const isOverdue = daysUntilDue !== null && daysUntilDue < 0;
  const isDueSoon =
    daysUntilDue !== null && daysUntilDue <= 3 && daysUntilDue >= 0;

  const handleStatusChange = async (newStatus: TaskStatus) => {
    if (newStatus === task.status) return;

    const previousStatus = task.status;
    setIsUpdatingStatus(true);

    try {
      await updateTask({
        variables: {
          id: task.id,
          input: {
            status: newStatus,
          },
        },
        optimisticResponse: {
          updateTask: {
            __typename: "UpdateTaskPayload",
            task: {
              ...task,
              status: newStatus,
              updatedAt: new Date().toISOString(),
            },
            errors: [],
          },
        },
        update: (cache, { data }) => {
          if (data?.updateTask?.task) {
            // Update task in cache
            updateTaskInCache(task.id, { status: newStatus });

            // Update project statistics
            updateProjectStatisticsCache(task.project.id, {
              from: previousStatus,
              to: newStatus,
            });
          }
        },
      });
      onStatusUpdate();
    } catch (error) {
      console.error("Failed to update task status:", error);
      // Optimistic update will be automatically reverted by Apollo
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const getStatusIcon = (status: TaskStatus) => {
    switch (status) {
      case TaskStatus.TODO:
        return (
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
              d="M9 12l2 2 4-4"
            />
          </svg>
        );
      case TaskStatus.IN_PROGRESS:
        return (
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
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        );
      case TaskStatus.DONE:
        return (
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
              clipRule="evenodd"
            />
          </svg>
        );
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <h4
          className="font-medium text-gray-900 line-clamp-2 flex-1 mr-2 cursor-pointer hover:text-blue-600 transition-colors"
          onClick={() => onViewDetails?.(task.id)}
          title="Click to view details"
        >
          {task.title}
        </h4>
        <button
          onClick={() => onEdit(task)}
          className="p-1 text-gray-400 hover:text-gray-600 transition-colors flex-shrink-0"
          title="Edit task"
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

      {/* Description */}
      {task.description && (
        <p className="text-sm text-gray-600 mb-3 line-clamp-2">
          {task.description}
        </p>
      )}

      {/* Priority and Status */}
      <div className="flex items-center space-x-2 mb-3">
        <span
          className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
            priorityColors[task.priority]
          }`}
        >
          {priorityLabels[task.priority]}
        </span>
      </div>

      {/* Due Date */}
      {task.dueDate && (
        <div className="mb-3">
          <div className="flex items-center text-xs">
            <svg
              className="w-3 h-3 mr-1 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            <span
              className={`${
                isOverdue
                  ? "text-red-600 font-medium"
                  : isDueSoon
                  ? "text-yellow-600 font-medium"
                  : "text-gray-500"
              }`}
            >
              {formatDate(task.dueDate)}
              {isOverdue && ` (${Math.abs(daysUntilDue!)} days overdue)`}
              {isDueSoon && ` (${daysUntilDue} days left)`}
            </span>
          </div>
        </div>
      )}

      {/* Assignee */}
      {task.assignee && (
        <div className="mb-3">
          <div className="flex items-center text-xs text-gray-500">
            <svg
              className="w-3 h-3 mr-1"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
              />
            </svg>
            <span>{task.assignee.email}</span>
          </div>
        </div>
      )}

      {/* Status Update Controls */}
      <div className="border-t border-gray-100 pt-3">
        <div className="flex items-center justify-between">
          <span className="text-xs text-gray-500">Status</span>
          <div className="flex items-center space-x-1">
            {Object.values(TaskStatus).map((status) => (
              <button
                key={status}
                onClick={() => handleStatusChange(status)}
                disabled={isUpdatingStatus}
                className={`flex items-center space-x-1 px-2 py-1 rounded text-xs font-medium transition-colors ${
                  task.status === status
                    ? statusColors[status]
                    : "bg-gray-50 text-gray-600 hover:bg-gray-100"
                } ${isUpdatingStatus ? "opacity-50 cursor-not-allowed" : ""}`}
                title={`Mark as ${statusLabels[status]}`}
              >
                {getStatusIcon(status)}
                <span className="hidden sm:inline">{statusLabels[status]}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
