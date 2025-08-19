import React, { useState } from "react";
import { useMutation } from "@apollo/client";
import { ADD_TASK_COMMENT } from "../../graphql/mutations";
import { TaskCommentInput } from "../../types/graphql";
import { generateTempId, addCommentToTaskCache } from "../../lib/apollo-client";

interface CommentInputProps {
  taskId: string;
  onCommentAdded: () => void;
}

export const CommentInput: React.FC<CommentInputProps> = ({
  taskId,
  onCommentAdded,
}) => {
  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [addComment] = useMutation(ADD_TASK_COMMENT);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!content.trim()) {
      setError("Comment cannot be empty");
      return;
    }

    if (content.trim().length < 1) {
      setError("Comment must be at least 1 character long");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const input: TaskCommentInput = {
        task_id: taskId,
        content: content.trim(),
      };

      // Generate temporary ID for optimistic response
      const tempId = generateTempId();
      const now = new Date().toISOString();

      const result = await addComment({
        variables: { input },
        optimisticResponse: {
          addTaskComment: {
            __typename: "AddTaskCommentPayload",
            comment: {
              __typename: "TaskComment",
              id: tempId,
              content: content.trim(),
              createdAt: now,
              updatedAt: now,
              author: {
                __typename: "User",
                id: "1", // Placeholder - should come from auth context
                username: "You",
                email: "",
              },
              task: {
                __typename: "Task",
                id: taskId,
                title: "",
              },
            },
            errors: [],
          },
        },
        update: (cache, { data }) => {
          if (data?.addTaskComment?.comment) {
            // Add the new comment to task's comment list
            addCommentToTaskCache(taskId, data.addTaskComment.comment);
          }
        },
      });

      if (result.data?.addTaskComment?.errors?.length > 0) {
        const backendErrors = result.data.addTaskComment.errors
          .map((error: any) => error.message)
          .join(", ");
        setError(backendErrors);
        return;
      }

      // Success - clear form and notify parent
      setContent("");
      onCommentAdded();
    } catch (error) {
      console.error("Failed to add comment:", error);
      setError("Failed to add comment. Please try again.");
      // Optimistic update will be automatically reverted by Apollo
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSubmit(e as any);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label htmlFor="comment" className="sr-only">
          Add a comment
        </label>
        <textarea
          id="comment"
          rows={3}
          value={content}
          onChange={(e) => {
            setContent(e.target.value);
            if (error) setError("");
          }}
          onKeyDown={handleKeyDown}
          placeholder="Add a comment..."
          className={`block w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none ${
            error
              ? "border-red-300 focus:border-red-500"
              : "border-gray-300 focus:border-blue-500"
          }`}
          disabled={isSubmitting}
        />
        {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
      </div>

      <div className="flex items-center justify-between">
        <p className="text-xs text-gray-500">
          Press{" "}
          <kbd className="px-1 py-0.5 text-xs bg-gray-100 border border-gray-300 rounded">
            ⌘
          </kbd>{" "}
          +{" "}
          <kbd className="px-1 py-0.5 text-xs bg-gray-100 border border-gray-300 rounded">
            Enter
          </kbd>{" "}
          to submit
        </p>
        <div className="flex items-center space-x-2">
          {content.trim() && (
            <button
              type="button"
              onClick={() => {
                setContent("");
                setError("");
              }}
              className="px-3 py-1 text-sm text-gray-500 hover:text-gray-700 transition-colors"
              disabled={isSubmitting}
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={!content.trim() || isSubmitting}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isSubmitting ? (
              <>
                <svg
                  className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                Posting...
              </>
            ) : (
              "Post Comment"
            )}
          </button>
        </div>
      </div>
    </form>
  );
};
