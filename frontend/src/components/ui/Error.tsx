import React from "react";
import { ApolloError } from "@apollo/client";

interface ErrorProps {
  title?: string;
  message?: string;
  error?: ApolloError | Error;
  onRetry?: () => void;
  fullScreen?: boolean;
  className?: string;
}

const ErrorIcon: React.FC = () => (
  <svg
    className="w-12 h-12 text-red-500"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 18.5c-.77.833.192 2.5 1.732 2.5z"
    />
  </svg>
);

const RefreshIcon: React.FC = () => (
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
      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
    />
  </svg>
);

export const Error: React.FC<ErrorProps> = ({
  title = "Something went wrong",
  message,
  error,
  onRetry,
  fullScreen = false,
  className = "",
}) => {
  // Extract meaningful error message
  const getErrorMessage = (): string => {
    if (message) return message;

    if (error) {
      if ("graphQLErrors" in error && error.graphQLErrors.length > 0) {
        return error.graphQLErrors[0].message;
      }
      if ("networkError" in error && error.networkError) {
        return "Network error occurred. Please check your connection.";
      }
      return error.message;
    }

    return "An unexpected error occurred.";
  };

  const errorMessage = getErrorMessage();

  if (fullScreen) {
    return (
      <div
        className="fixed inset-0 bg-white flex items-center justify-center z-50 p-4"
        role="alert"
        aria-live="assertive"
      >
        <div className="max-w-md w-full text-center">
          <ErrorIcon />
          <h2
            className="mt-4 text-2xl font-bold text-gray-900"
            id="error-title"
          >
            {title}
          </h2>
          <p className="mt-2 text-gray-600" id="error-message">
            {errorMessage}
          </p>
          {onRetry && (
            <button
              onClick={onRetry}
              className="mt-6 btn-primary inline-flex items-center space-x-2 transition-all duration-200 hover:scale-105 focus:scale-105"
              aria-describedby="error-title error-message"
            >
              <RefreshIcon />
              <span>Try Again</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col items-center justify-center p-8 text-center ${className}`}
      role="alert"
      aria-live="polite"
    >
      <ErrorIcon />
      <h3 className="mt-4 text-lg font-semibold text-gray-900" id="error-title">
        {title}
      </h3>
      <p className="mt-2 text-gray-600 max-w-md" id="error-message">
        {errorMessage}
      </p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-4 btn-secondary inline-flex items-center space-x-2 transition-all duration-200 hover:scale-105 focus:scale-105"
          aria-describedby="error-title error-message"
        >
          <RefreshIcon />
          <span>Try Again</span>
        </button>
      )}
    </div>
  );
};

// Inline error component for forms
export const InlineError: React.FC<{ message: string; id?: string }> = ({
  message,
  id,
}) => (
  <div
    className="flex items-center space-x-2 text-red-600 text-sm mt-1 animate-in slide-in-from-top-1 duration-200"
    role="alert"
    aria-live="polite"
    id={id}
  >
    <svg
      className="w-4 h-4 flex-shrink-0"
      fill="currentColor"
      viewBox="0 0 20 20"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
        clipRule="evenodd"
      />
    </svg>
    <span>{message}</span>
  </div>
);

// Card error component
export const CardError: React.FC<{
  onRetry?: () => void;
  title?: string;
  message?: string;
}> = ({
  onRetry,
  title = "Failed to load",
  message = "Unable to fetch data",
}) => (
  <div className="card">
    <Error title={title} message={message} onRetry={onRetry} className="py-4" />
  </div>
);
