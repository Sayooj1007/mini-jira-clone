import { useEffect, useState } from "react";
import api from "../services/api";

function TicketComments({ ticketId }) {
  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [commentsError, setCommentsError] = useState("");

  const [newComment, setNewComment] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);

  useEffect(() => {
    const fetchComments = async () => {
      try {
        setCommentsLoading(true);
        setCommentsError("");

        const response = await api.get(`/tickets/${ticketId}/comments`);
        setComments(response.data.comments);
      } catch (error) {
        setCommentsError(
          error.response?.data?.message || "Failed to load comments",
        );
      } finally {
        setCommentsLoading(false);
      }
    };

    fetchComments();
  }, [ticketId]);

  const handleAddComment = async (e) => {
    e.preventDefault();

    if (!newComment.trim()) {
      return;
    }

    try {
      setSubmittingComment(true);
      setCommentsError("");

      const response = await api.post(`/tickets/${ticket.id}/comments`, {
        content: newComment.trim(),
      });

      setComments((previous) => [...previous, response.data.comment]);

      setNewComment("");
    } catch (error) {
      setCommentsError(
        error.response?.data?.message || "Failed to add comment",
      );
    } finally {
      setSubmittingComment(false);
    }
  };

  return (
    <div className="border-t pt-5">
      <h3 className="mb-4 text-lg font-semibold text-gray-900">
        Comments ({comments.length})
      </h3>
      {commentsLoading ? (
        <p className="text-sm text-gray-500">Loading comments...</p>
      ) : commentsError ? (
        <p className="text-sm text-red-600">{commentsError}</p>
      ) : comments.length === 0 ? (
        <p className="text-sm text-gray-500">No comments yet.</p>
      ) : (
        <div className="space-y-4">
          {comments.map((comment) => (
            <div key={comment.id} className="rounded-lg bg-gray-50 p-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-semibold text-gray-800">
                  {comment.author_name}
                </p>

                <p className="text-sm text-gray-500">
                  {new Date(comment.created_at).toLocaleString()}
                </p>
              </div>
              <p className="text-sm text-gray-700 whitespace-pre-wrap">
                {comment.content}
              </p>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleAddComment} className="mt-5 space-y-3">
        <textarea
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Write a comment..."
          rows="3"
          className="w-full rounded-lg border p-3 text-sm"
        />

        <button
          type="submit"
          disabled={submittingComment || !newComment.trim()}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {submittingComment ? "Posting..." : "Add Comment"}
        </button>
      </form>
    </div>
  );
}

export default TicketComments;
