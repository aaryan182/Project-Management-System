import React, { useState, useEffect } from "react";
import { useMutation } from "@apollo/client";
import { Task, TaskPriority, TaskInput, TaskStatus } from "../../types/graphql";
import { CREATE_TASK, UPDATE_TASK } from "../../graphql/mutations";
import {
  generateTempId,
  addTaskToProjectCache,
  updateTaskInCache,
} from "../../lib/apollo-client";
import { FormModal } from "../ui/Modal";
import { InlineError } from "../ui/Error";

interface TaskFormProps {
  task?: Task | null;
  projectId: string;
  onClose: () => void;
  onSuccess: () => void;
}

interface FormData {
  title: string;
  description: string;
  priority: TaskPriority;
  dueDate: string;
  assigneeId: string;
}

const priorityOptions = [
  { value: TaskPriority.HIGH, label: "High" },
  { value: TaskPriority.MEDIUM, label: "Medium" },
  { value: TaskPriority.LOW, label: "Low" },
];

const formatDateForInput = (dateString?: string) => {
  if (!dateString) return "";
  const date = new Date(dateString);
  return date.toISOString().slice(0, 16); // YYYY-MM-DDTHH:MM
};

export const TaskForm: React.FC<TaskFormProps> = ({
  task,
  projectId,
  onClose,
  onSuccess,
}) => {
  const isEditing = !!task;
  const [createTask, { loading: creating }] = useMutation(CREATE_TASK);
  const [updateTask, { loading: updating }] = useMutation(UPDATE_TASK);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState<FormData>({
    title: "",
    description: "",
    priority: TaskPriority.MEDIUM,
    dueDate: "",
    assigneeId: "",
  });

  // Populate form data when editing
  useEffect(() => {
    if (task) {
      setFormData({
        title: task.title || "",
        description: task.description || "",
        priority: task.priority || TaskPriority.MEDIUM,
        dueDate: formatDateForInput(task.dueDate),
        assigneeId: task.assignee?.id || "",
      });
    }
  }, [task]);

  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = "Title is required";
    } else if (formData.title.trim().length < 2) {
      newErrors.title = "Title must be at least 2 characters";
    }

    // Note: For now we're using assigneeId directly
    // In a real application, you might want to implement a user search/selection component

    if (formData.dueDate) {
      const dueDate = new Date(formData.dueDate);
      const now = new Date();
      if (dueDate < now) {
        newErrors.dueDate = "Due date cannot be in the past";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      if (isEditing) {
        const input: TaskInput = {
          title: formData.title.trim(),
          description: formData.description.trim() || undefined,
          priority: formData.priority,
          due_date: formData.dueDate || undefined,
          assigned_to_id: formData.assigneeId || undefined,
        };

        const result = await updateTask({
          variables: {
            id: task!.id,
            input,
          },
          optimisticResponse: {
            updateTask: {
              __typename: "UpdateTaskPayload",
              task: {
                ...task!,
                title: formData.title.trim(),
                description: formData.description.trim() || null,
                priority: formData.priority,
                dueDate: formData.dueDate || null,
                assignee: formData.assigneeId
                  ? {
                      __typename: "User",
                      id: formData.assigneeId,
                      username: "",
                      email: "",
                    }
                  : null,
                updatedAt: new Date().toISOString(),
              },
              errors: [],
            },
          },
          update: (cache, { data }) => {
            if (data?.updateTask?.task) {
              // Update task in cache
              updateTaskInCache(task!.id, {
                title: formData.title.trim(),
                description: formData.description.trim() || null,
                priority: formData.priority,
                dueDate: formData.dueDate || null,
              });
            }
          },
        });

        if (result.data?.updateTask?.errors?.length > 0) {
          const backendErrors: Record<string, string> = {};
          result.data.updateTask.errors.forEach((error: any) => {
            if (error.field) {
              backendErrors[error.field] = error.message;
            }
          });
          setErrors(backendErrors);
          return;
        }
      } else {
        const input: TaskInput = {
          title: formData.title.trim(),
          description: formData.description.trim() || undefined,
          priority: formData.priority,
          due_date: formData.dueDate || undefined,
          project_id: projectId,
          assigned_to_id: formData.assigneeId || undefined,
        };

        // Generate temporary ID for optimistic response
        const tempId = generateTempId();
        const now = new Date().toISOString();

        const result = await createTask({
          variables: { input },
          optimisticResponse: {
            createTask: {
              __typename: "CreateTaskPayload",
              task: {
                __typename: "Task",
                id: tempId,
                title: formData.title.trim(),
                description: formData.description.trim() || null,
                status: TaskStatus.TODO,
                priority: formData.priority,
                dueDate: formData.dueDate || null,
                createdAt: now,
                updatedAt: now,
                project: {
                  __typename: "Project",
                  id: projectId,
                  name: "", // Will be filled by cache
                  organization: {
                    __typename: "Organization",
                    id: "",
                    slug: "",
                  },
                },
                assignee: formData.assigneeId
                  ? {
                      __typename: "User",
                      id: formData.assigneeId,
                      username: "",
                      email: "",
                    }
                  : null,
                creator: {
                  __typename: "User",
                  id: "1", // Placeholder - should come from auth context
                  username: "",
                  email: "",
                },
              },
              errors: [],
            },
          },
          update: (cache, { data }) => {
            if (data?.createTask?.task) {
              // Add the new task to project's task list
              addTaskToProjectCache(projectId, data.createTask.task);
            }
          },
        });

        if (result.data?.createTask?.errors?.length > 0) {
          const backendErrors: Record<string, string> = {};
          result.data.createTask.errors.forEach((error: any) => {
            if (error.field) {
              backendErrors[error.field] = error.message;
            }
          });
          setErrors(backendErrors);
          return;
        }
      }

      onSuccess();
    } catch (error) {
      console.error("Failed to save task:", error);
      setErrors({ general: "Failed to save task. Please try again." });
    }
  };

  const isLoading = creating || updating;

  return (
    <FormModal
      isOpen={true}
      onClose={onClose}
      title={isEditing ? "Edit Task" : "Create New Task"}
      onSubmit={handleSubmit}
      submitLabel={isEditing ? "Update Task" : "Create Task"}
      isSubmitting={isLoading}
      size="lg"
    >
      {/* General Error */}
      {errors.general && (
        <div
          className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md"
          role="alert"
        >
          <p className="text-sm text-red-700">{errors.general}</p>
        </div>
      )}
      {/* Title */}
      <div>
        <label htmlFor="title" className="form-label">
          Title *
        </label>
        <input
          type="text"
          id="title"
          name="title"
          value={formData.title}
          onChange={handleInputChange}
          className={`form-input ${
            errors.title ? "border-red-300 focus:border-red-500" : ""
          }`}
          placeholder="Enter task title"
          disabled={isLoading}
          aria-describedby={errors.title ? "title-error" : undefined}
          aria-invalid={!!errors.title}
          required
        />
        {errors.title && (
          <InlineError message={errors.title} id="title-error" />
        )}
      </div>

      {/* Description */}
      <div>
        <label
          htmlFor="description"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Description
        </label>
        <textarea
          id="description"
          name="description"
          value={formData.description}
          onChange={handleInputChange}
          rows={4}
          className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          placeholder="Enter task description (optional)"
          disabled={isLoading}
        />
      </div>

      {/* Priority and Due Date Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Priority */}
        <div>
          <label
            htmlFor="priority"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Priority
          </label>
          <select
            id="priority"
            name="priority"
            value={formData.priority}
            onChange={handleInputChange}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            disabled={isLoading}
          >
            {priorityOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {/* Due Date */}
        <div>
          <label
            htmlFor="dueDate"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Due Date
          </label>
          <input
            type="datetime-local"
            id="dueDate"
            name="dueDate"
            value={formData.dueDate}
            onChange={handleInputChange}
            className={`block w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              errors.dueDate
                ? "border-red-300 focus:border-red-500"
                : "border-gray-300 focus:border-blue-500"
            }`}
            disabled={isLoading}
          />
          {errors.dueDate && (
            <p className="mt-1 text-sm text-red-600">{errors.dueDate}</p>
          )}
        </div>
      </div>

      {/* Assignee ID */}
      <div>
        <label
          htmlFor="assigneeId"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Assignee ID
        </label>
        <input
          type="text"
          id="assigneeId"
          name="assigneeId"
          value={formData.assigneeId}
          onChange={handleInputChange}
          className={`block w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            errors.assigneeId
              ? "border-red-300 focus:border-red-500"
              : "border-gray-300 focus:border-blue-500"
          }`}
          placeholder="User ID (optional)"
          disabled={isLoading}
        />
        {errors.assigneeId && (
          <p className="mt-1 text-sm text-red-600">{errors.assigneeId}</p>
        )}
        <p className="mt-1 text-xs text-gray-500">
          Leave empty to create an unassigned task. In a production app, this
          would be a user search/dropdown.
        </p>
      </div>
    </FormModal>
  );
};
