import React, { useState, useEffect } from "react";
import { useMutation } from "@apollo/client";
import { CREATE_PROJECT, UPDATE_PROJECT } from "../../graphql/mutations";
import { Project, ProjectStatus } from "../../types/graphql";
import { useOrganization } from "../../contexts/OrganizationContext";
import { FormModal } from "../ui/Modal";
import { InlineError } from "../ui/Error";

interface ProjectFormProps {
  project?: Project | null;
  onClose: () => void;
  onSuccess: () => void;
}

interface FormData {
  name: string;
  description: string;
  status: ProjectStatus;
  startDate: string;
  endDate: string;
}

interface FormErrors {
  name?: string;
  description?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  general?: string;
}

interface GraphQLError {
  code: string;
  message: string;
  field?: string;
}

const initialFormData: FormData = {
  name: "",
  description: "",
  status: ProjectStatus.ACTIVE,
  startDate: "",
  endDate: "",
};

export const ProjectForm: React.FC<ProjectFormProps> = ({
  project,
  onClose,
  onSuccess,
}) => {
  const { currentOrganization } = useOrganization();
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [createProject] = useMutation(CREATE_PROJECT);
  const [updateProject] = useMutation(UPDATE_PROJECT);

  // Initialize form data when project changes
  useEffect(() => {
    if (project) {
      setFormData({
        name: project.name || "",
        description: project.description || "",
        status: project.status || ProjectStatus.ACTIVE,
        startDate: project.startDate || "",
        endDate: project.endDate || "",
      });
    } else {
      setFormData(initialFormData);
    }
    setErrors({});
  }, [project]);

  // Client-side validation
  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    // Name validation
    if (!formData.name.trim()) {
      newErrors.name = "Project name is required";
    } else if (formData.name.trim().length < 2) {
      newErrors.name = "Project name must be at least 2 characters long";
    } else if (formData.name.trim().length > 100) {
      newErrors.name = "Project name must be less than 100 characters";
    }

    // Description validation (optional but if provided, check length)
    if (formData.description.trim().length > 500) {
      newErrors.description = "Description must be less than 500 characters";
    }

    // Date validation
    if (formData.startDate && formData.endDate) {
      const startDate = new Date(formData.startDate);
      const endDate = new Date(formData.endDate);

      if (endDate <= startDate) {
        newErrors.endDate = "End date must be after start date";
      }
    }

    // Check if end date is in the past for new projects
    if (!project && formData.endDate) {
      const endDate = new Date(formData.endDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (endDate < today) {
        newErrors.endDate = "End date cannot be in the past";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Map GraphQL errors to form fields
  const mapGraphQLErrors = (graphqlErrors: GraphQLError[]) => {
    const newErrors: FormErrors = {};

    graphqlErrors.forEach((error) => {
      if (error.field && error.field in formData) {
        newErrors[error.field as keyof FormErrors] = error.message;
      } else {
        newErrors.general = error.message;
      }
    });

    setErrors(newErrors);
  };

  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Clear error for this field when user starts typing
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    if (!currentOrganization) {
      setErrors({ general: "Organization context required" });
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      const input = {
        organizationId: currentOrganization.id,
        name: formData.name.trim(),
        description: formData.description.trim() || undefined,
        status: formData.status,
        startDate: formData.startDate || undefined,
        endDate: formData.endDate || undefined,
      };

      if (project) {
        // Update existing project
        const { data } = await updateProject({
          variables: {
            id: project.id,
            input,
          },
        });

        if (data?.updateProject?.errors?.length > 0) {
          mapGraphQLErrors(data.updateProject.errors);
          return;
        }
      } else {
        // Create new project
        const { data } = await createProject({
          variables: { input },
        });

        if (data?.createProject?.errors?.length > 0) {
          mapGraphQLErrors(data.createProject.errors);
          return;
        }
      }

      onSuccess();
    } catch (error: any) {
      console.error("Form submission error:", error);
      setErrors({
        general:
          error.message || "An unexpected error occurred. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <FormModal
      isOpen={true}
      onClose={onClose}
      title={project ? "Edit Project" : "Create New Project"}
      onSubmit={handleSubmit}
      submitLabel={project ? "Update Project" : "Create Project"}
      isSubmitting={isSubmitting}
      size="lg"
    >
      {/* General Error */}
      {errors.general && (
        <div className="rounded-md bg-red-50 p-4" role="alert">
          <div className="flex">
            <svg
              className="h-5 w-5 text-red-400"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                clipRule="evenodd"
              />
            </svg>
            <div className="ml-3">
              <p className="text-sm text-red-800">{errors.general}</p>
            </div>
          </div>
        </div>
      )}

      {/* Project Name */}
      <div>
        <label htmlFor="name" className="form-label">
          Project Name *
        </label>
        <input
          type="text"
          id="name"
          name="name"
          value={formData.name}
          onChange={handleInputChange}
          className={`form-input ${
            errors.name
              ? "border-red-300 focus:ring-red-500 focus:border-red-500"
              : ""
          }`}
          placeholder="Enter project name"
          maxLength={100}
          aria-describedby={errors.name ? "name-error" : undefined}
          aria-invalid={!!errors.name}
          required
        />
        {errors.name && <InlineError message={errors.name} id="name-error" />}
      </div>

      {/* Description */}
      <div>
        <label htmlFor="description" className="form-label">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          value={formData.description}
          onChange={handleInputChange}
          rows={3}
          className={`form-textarea ${
            errors.description
              ? "border-red-300 focus:ring-red-500 focus:border-red-500"
              : ""
          }`}
          placeholder="Enter project description (optional)"
          maxLength={500}
          aria-describedby={`${
            errors.description ? "description-error " : ""
          }description-help`}
          aria-invalid={!!errors.description}
        />
        {errors.description && (
          <InlineError message={errors.description} id="description-error" />
        )}
        <p id="description-help" className="mt-1 text-sm text-gray-500">
          {formData.description.length}/500 characters
        </p>
      </div>

      {/* Status */}
      <div>
        <label htmlFor="status" className="form-label">
          Status
        </label>
        <select
          id="status"
          name="status"
          value={formData.status}
          onChange={handleInputChange}
          className={`form-select ${
            errors.status
              ? "border-red-300 focus:ring-red-500 focus:border-red-500"
              : ""
          }`}
          aria-describedby={errors.status ? "status-error" : undefined}
          aria-invalid={!!errors.status}
        >
          <option value={ProjectStatus.ACTIVE}>Active</option>
          <option value={ProjectStatus.ON_HOLD}>On Hold</option>
          <option value={ProjectStatus.COMPLETED}>Completed</option>
        </select>
        {errors.status && (
          <InlineError message={errors.status} id="status-error" />
        )}
      </div>

      {/* Dates */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Start Date */}
        <div>
          <label htmlFor="startDate" className="form-label">
            Start Date
          </label>
          <input
            type="date"
            id="startDate"
            name="startDate"
            value={formData.startDate}
            onChange={handleInputChange}
            className={`form-input ${
              errors.startDate
                ? "border-red-300 focus:ring-red-500 focus:border-red-500"
                : ""
            }`}
            aria-describedby={errors.startDate ? "startDate-error" : undefined}
            aria-invalid={!!errors.startDate}
          />
          {errors.startDate && (
            <InlineError message={errors.startDate} id="startDate-error" />
          )}
        </div>

        {/* End Date */}
        <div>
          <label htmlFor="endDate" className="form-label">
            End Date
          </label>
          <input
            type="date"
            id="endDate"
            name="endDate"
            value={formData.endDate}
            onChange={handleInputChange}
            className={`form-input ${
              errors.endDate
                ? "border-red-300 focus:ring-red-500 focus:border-red-500"
                : ""
            }`}
            aria-describedby={errors.endDate ? "endDate-error" : undefined}
            aria-invalid={!!errors.endDate}
          />
          {errors.endDate && (
            <InlineError message={errors.endDate} id="endDate-error" />
          )}
        </div>
      </div>
    </FormModal>
  );
};
