import React, { useState } from "react";
import { useQuery } from "@apollo/client";
import { Task, TaskStatus, TaskPriority } from "../../types/graphql";
import { GET_TASK, GET_TASK_COMMENTS } from "../../graphql/queries";
import { Loading } from "../ui/Loading";
import { Error } from "../ui/Error";
import { CommentsThread } from "./CommentsThread";
import { CommentInput } from "./CommentInput";
import { TaskDetailSkeleton } from "../ui/Skeleton";
import { Modal } from "../ui/Modal";

interface TaskDetailProps {
  taskId: string;
  onClose: () => void;
  onEdit: (task: Task) => void;
}

interface TaskQueryData {
  task: Task;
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

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatDueDate = (dateString?: string) => {
  if (!dateString) return null;
  const now = new Date();
  const due = new Date(dateString);
  const diffTime = due.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  const formattedDate = new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  if (diffDays < 0) {
    return { text: formattedDate, status: "overdue", days: Math.abs(diffDays) };
  } else if (diffDays <= 3) {
    return { text: formattedDate, status: "due-soon", days: diffDays };
  }
  return { text: formattedDate, status: "normal", days: diffDays };
};

export const TaskDetail: React.FC<TaskDetailProps> = ({
  taskId,
  onClose,
  onEdit,
}) => {
  const [refreshComments, setRefreshComments] = useState(0);

  const {
    data: taskData,
    loading: taskLoading,
    error: taskError,
    refetch: refetchTask,
  } = useQuery<TaskQueryData>(GET_TASK, {
    variables: { id: taskId },
    errorPolicy: "partial",
  });

  const handleCommentAdded = () => {
    setRefreshComments((prev) => prev + 1);
  };

  if (taskLoading) {
    return (
      <div className="modal-overlay">
        <TaskDetailSkeleton />
      </div>
    );
  }

  if (taskError || !taskData?.task) {
    return (
      <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
        <div className="relative top-20 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md bg-white">
          <div className="flex items-center justify-center py-12">
            <Error
              title="Failed to load task"
              message={taskError?.message || "Task not found"}
              onRetry={() => refetchTask()}
            />
          </div>
        </div>
      </div>
    );
  }

  const task = taskData.task;
  const dueDate = formatDueDate(task.dueDate);

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-10 mx-auto p-5 border w-full max-w-4xl shadow-lg rounded-md bg-white mb-10">
        {/* Header */}
        <div className="flex items-start justify-between mb-6 pb-4 border-b border-gray-200">
          <div className="flex-1 min-w-0">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              {task.title}
            </h2>
            <div className="flex items-center space-x-3">
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  statusColors[task.status]
                }`}
              >
                {statusLabels[task.status]}
              </span>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  priorityColors[task.priority]
                }`}
              >
                {priorityLabels[task.priority]}
              </span>
            </div>
          </div>
          <div className="flex items-center space-x-2 ml-4">
            <button
              onClick={() => onEdit(task)}
              className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
              title="Edit task"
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
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 transition-colors"
              title="Close"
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
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        </div>

        {/* Task Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Left Column - Task Details */}
          <div className="space-y-6">
            {/* Description */}
            {task.description && (
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-2">
                  Description
                </h3>
                <p className="text-gray-900 whitespace-pre-wrap">
                  {task.description}
                </p>
              </div>
            )}

            {/* Project Info */}
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">
                Project
              </h3>
              <p className="text-gray-900">{task.project.name}</p>
            </div>
          </div>

          {/* Right Column - Metadata */}
          <div className="space-y-6">
            {/* Assignee */}
            {task.assignee && (
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-2">
                  Assignee
                </h3>
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                    <span className="text-sm font-medium text-gray-600">
                      {task.assignee.username.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {task.assignee.username}
                    </p>
                    <p className="text-xs text-gray-500">
                      {task.assignee.email}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Due Date */}
            {dueDate && (
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-2">
                  Due Date
                </h3>
                <div className="flex items-center space-x-2">
                  <svg
                    className="w-4 h-4 text-gray-400"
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
                    className={`text-sm ${
                      dueDate.status === "overdue"
                        ? "text-red-600 font-medium"
                        : dueDate.status === "due-soon"
                        ? "text-yellow-600 font-medium"
                        : "text-gray-900"
                    }`}
                  >
                    {dueDate.text}
                    {dueDate.status === "overdue" &&
                      ` (${dueDate.days} days overdue)`}
                    {dueDate.status === "due-soon" &&
                      ` (${dueDate.days} days left)`}
                  </span>
                </div>
              </div>
            )}

            {/* Created By */}
            {task.creator && (
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-2">
                  Created By
                </h3>
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                    <span className="text-sm font-medium text-gray-600">
                      {task.creator.username.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {task.creator.username}
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatDate(task.createdAt)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Last Updated */}
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">
                Last Updated
              </h3>
              <p className="text-sm text-gray-900">
                {formatDate(task.updatedAt)}
              </p>
            </div>
          </div>
        </div>

        {/* Comments Section */}
        <div className="border-t border-gray-200 pt-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Comments</h3>

          {/* Comment Input */}
          <div className="mb-6">
            <CommentInput taskId={taskId} onCommentAdded={handleCommentAdded} />
          </div>

          {/* Comments Thread */}
          <CommentsThread taskId={taskId} refreshTrigger={refreshComments} />
        </div>
      </div>
    </div>
  );
};
