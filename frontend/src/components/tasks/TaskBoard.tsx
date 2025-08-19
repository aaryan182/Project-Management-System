import React from "react";
import { Task, TaskStatus } from "../../types/graphql";
import { TaskViewMode } from "../../pages/ProjectDetail";
import { TaskCard } from "./TaskCard";
import { TaskList } from "./TaskList";

interface TaskBoardProps {
  tasks: Task[];
  viewMode: TaskViewMode;
  onEditTask: (task: Task) => void;
  onTaskUpdate: () => void;
  onViewDetails?: (taskId: string) => void;
}

const statusColumns = [
  { status: TaskStatus.TODO, label: "To Do", color: "bg-gray-100" },
  {
    status: TaskStatus.IN_PROGRESS,
    label: "In Progress",
    color: "bg-blue-100",
  },
  { status: TaskStatus.DONE, label: "Done", color: "bg-green-100" },
];

export const TaskBoard: React.FC<TaskBoardProps> = ({
  tasks,
  viewMode,
  onEditTask,
  onTaskUpdate,
  onViewDetails,
}) => {
  // Group tasks by status for board view
  const tasksByStatus = statusColumns.reduce((acc, column) => {
    acc[column.status] = tasks.filter((task) => task.status === column.status);
    return acc;
  }, {} as Record<TaskStatus, Task[]>);

  if (viewMode === "list") {
    return (
      <TaskList
        tasks={tasks}
        onEditTask={onEditTask}
        onTaskUpdate={onTaskUpdate}
        onViewDetails={onViewDetails}
      />
    );
  }

  // Board view
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {statusColumns.map((column) => (
        <div
          key={column.status}
          className="bg-white rounded-lg shadow-sm border border-gray-200"
        >
          {/* Column Header */}
          <div
            className={`${column.color} px-4 py-3 border-b border-gray-200 rounded-t-lg`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">{column.label}</h3>
              <span className="bg-white text-gray-600 text-sm px-2 py-1 rounded-full">
                {tasksByStatus[column.status]?.length || 0}
              </span>
            </div>
          </div>

          {/* Tasks Column */}
          <div className="p-4 space-y-3 min-h-[200px]">
            {tasksByStatus[column.status]?.length > 0 ? (
              tasksByStatus[column.status].map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onEdit={onEditTask}
                  onStatusUpdate={onTaskUpdate}
                  onViewDetails={onViewDetails}
                />
              ))
            ) : (
              <div className="text-center text-gray-500 py-8">
                <svg
                  className="w-8 h-8 mx-auto mb-2 text-gray-300"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                  />
                </svg>
                <p className="text-sm">No tasks</p>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};
