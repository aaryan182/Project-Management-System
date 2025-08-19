import React, { useState } from "react";
import { useQuery } from "@apollo/client";
import { GET_TASK_COMMENTS } from "../../graphql/queries";
import { TaskComment } from "../../types/graphql";
import { Loading } from "../ui/Loading";
import { Error } from "../ui/Error";
import { CommentsListSkeleton, CommentsEmptyState } from "../ui/Skeleton";
import { CommentsEmptyState as EmptyState } from "../ui/EmptyState";

interface CommentsThreadProps {
  taskId: string;
  refreshTrigger: number;
}

interface CommentsQueryData {
  taskComments: {
    edges: Array<{
      node: TaskComment;
      cursor: string;
    }>;
    pageInfo: {
      hasNextPage: boolean;
      hasPreviousPage: boolean;
      startCursor?: string;
      endCursor?: string;
    };
    totalCount: number;
  };
}

const COMMENTS_PER_PAGE = 10;

const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffTime = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
  const diffMinutes = Math.floor(diffTime / (1000 * 60));

  if (diffDays > 0) {
    return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
  } else if (diffHours > 0) {
    return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
  } else if (diffMinutes > 0) {
    return `${diffMinutes} minute${diffMinutes > 1 ? "s" : ""} ago`;
  } else {
    return "Just now";
  }
};

export const CommentsThread: React.FC<CommentsThreadProps> = ({
  taskId,
  refreshTrigger,
}) => {
  const [loadingMore, setLoadingMore] = useState(false);

  const { data, loading, error, fetchMore, refetch } =
    useQuery<CommentsQueryData>(GET_TASK_COMMENTS, {
      variables: {
        taskId,
        first: COMMENTS_PER_PAGE,
      },
      errorPolicy: "partial",
      notifyOnNetworkStatusChange: true,
    });

  // Refetch comments when refreshTrigger changes (new comment added)
  React.useEffect(() => {
    if (refreshTrigger > 0) {
      refetch();
    }
  }, [refreshTrigger, refetch]);

  const handleLoadMore = async () => {
    if (!data?.taskComments.pageInfo.hasNextPage || loadingMore) return;

    setLoadingMore(true);
    try {
      await fetchMore({
        variables: {
          after: data.taskComments.pageInfo.endCursor,
        },
        updateQuery: (prev, { fetchMoreResult }) => {
          if (!fetchMoreResult) return prev;

          return {
            taskComments: {
              ...fetchMoreResult.taskComments,
              edges: [
                ...prev.taskComments.edges,
                ...fetchMoreResult.taskComments.edges,
              ],
            },
          };
        },
      });
    } catch (error) {
      console.error("Failed to load more comments:", error);
    } finally {
      setLoadingMore(false);
    }
  };

  if (loading && !data) {
    return <CommentsListSkeleton count={3} />;
  }

  if (error) {
    return (
      <div className="py-8">
        <Error
          title="Failed to load comments"
          message={error.message}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const comments = data?.taskComments.edges?.map((edge) => edge.node) || [];
  const hasNextPage = data?.taskComments.pageInfo.hasNextPage || false;
  const totalCount = data?.taskComments.totalCount || 0;

  if (comments.length === 0) {
    return <EmptyState />;
  }

  return (
    <div className="space-y-4">
      {/* Comments count */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">
          {totalCount} comment{totalCount !== 1 ? "s" : ""}
        </p>
      </div>

      {/* Comments list */}
      <div className="space-y-4">
        {comments.map((comment) => (
          <div
            key={comment.id}
            className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow"
          >
            {/* Comment header */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                  <span className="text-sm font-medium text-gray-600">
                    {comment.author?.username.charAt(0).toUpperCase() || "?"}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {comment.author?.username || "Unknown User"}
                  </p>
                  <p className="text-xs text-gray-500">
                    {formatDate(comment.createdAt)}
                  </p>
                </div>
              </div>
              {comment.createdAt !== comment.updatedAt && (
                <span className="text-xs text-gray-400" title="Edited">
                  Edited
                </span>
              )}
            </div>

            {/* Comment content */}
            <div className="prose prose-sm max-w-none">
              <p className="text-gray-900 whitespace-pre-wrap">
                {comment.content}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Load more button */}
      {hasNextPage && (
        <div className="flex justify-center pt-4">
          <button
            onClick={handleLoadMore}
            disabled={loadingMore}
            className="inline-flex items-center px-4 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loadingMore ? (
              <>
                <svg
                  className="animate-spin -ml-1 mr-2 h-4 w-4 text-gray-500"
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
                Loading...
              </>
            ) : (
              `Load more comments (${totalCount - comments.length} remaining)`
            )}
          </button>
        </div>
      )}
    </div>
  );
};
