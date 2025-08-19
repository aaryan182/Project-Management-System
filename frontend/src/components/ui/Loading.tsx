import React from "react";

interface LoadingProps {
  size?: "sm" | "md" | "lg";
  text?: string;
  fullScreen?: boolean;
  className?: string;
}

const Spinner: React.FC<{ size: "sm" | "md" | "lg" }> = ({ size }) => {
  const sizeClasses = {
    sm: "w-4 h-4",
    md: "w-8 h-8",
    lg: "w-12 h-12",
  };

  return (
    <div
      className={`${sizeClasses[size]} border-2 border-gray-200 border-t-blue-600 rounded-full animate-spin`}
      role="status"
      aria-label="Loading"
    />
  );
};

export const Loading: React.FC<LoadingProps> = ({
  size = "md",
  text = "Loading...",
  fullScreen = false,
  className = "",
}) => {
  if (fullScreen) {
    return (
      <div
        className="fixed inset-0 bg-white bg-opacity-80 flex items-center justify-center z-50"
        role="dialog"
        aria-label="Loading"
        aria-live="polite"
      >
        <div className="flex flex-col items-center space-y-4">
          <Spinner size="lg" />
          <p className="text-gray-600 font-medium" id="loading-text">
            {text}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex items-center justify-center p-8 ${className}`}
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col items-center space-y-3">
        <Spinner size={size} />
        {text && (
          <p className="text-gray-600 text-sm" id="loading-text">
            {text}
          </p>
        )}
      </div>
    </div>
  );
};

// Inline loading component for buttons
export const ButtonLoading: React.FC = () => <Spinner size="sm" />;

// Card loading skeleton
export const CardLoading: React.FC = () => (
  <div className="card animate-pulse">
    <div className="space-y-4">
      <div className="h-4 bg-gray-200 rounded w-3/4"></div>
      <div className="space-y-2">
        <div className="h-3 bg-gray-200 rounded"></div>
        <div className="h-3 bg-gray-200 rounded w-5/6"></div>
      </div>
      <div className="flex space-x-2">
        <div className="h-6 bg-gray-200 rounded w-16"></div>
        <div className="h-6 bg-gray-200 rounded w-20"></div>
      </div>
    </div>
  </div>
);

// Table row loading skeleton
export const TableRowLoading: React.FC<{ columns?: number }> = ({
  columns = 4,
}) => (
  <tr className="animate-pulse">
    {Array.from({ length: columns }).map((_, index) => (
      <td key={index} className="px-6 py-4">
        <div className="h-4 bg-gray-200 rounded"></div>
      </td>
    ))}
  </tr>
);
