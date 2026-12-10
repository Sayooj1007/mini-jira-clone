import { useEffect, useState } from "react";
import api from "../services/api";


function TicketDetails({ticket, onClose, onTicketUpdated}) {
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState({
        title: ticket.title,
        description: ticket.description || '',
        type: ticket.type,
        priority: ticket.priority,
        status: ticket.status
    });

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [comments, setComments] = useState([]);
    const [commentsLoading, setCommentsLoading] = useState(true);
    const [commentsError, setCommentsError] = useState('');
    const [newComment, setNewComment] = useState('');
    const [submittingComment, setSubmittingComment] = useState(false);

    useEffect(() => {
        const fetchComments = async () => {
            try{
                setCommentsLoading(true);
                setCommentsError('');

                const response = await api.get(`/tickets/${ticket.id}/comments`);
                setComments(response.data.comments);

            } catch (error){
                setCommentsError(error.response?.data?.message || 'Failed to load comments');
            } finally {
                setCommentsLoading(false);
            }
        };
        fetchComments();
    }, [ticket.id]);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const handleUpdate = async (e) => {
        e.preventDefault();

        try{

            setSaving(true);
            setError('');

            const response = await api.patch(`/tickets/${ticket.id}`,{
                ...formData,
                version: ticket.version 
            });

            onTicketUpdated(response.data.ticket);
            setIsEditing(false);

        } catch (error){
            setError(error.response?.data?.message || 'Failed to update ticket');
        } finally{
            setSaving(false);
        }
    }

    const handleAddComment = async (e) => {
        e.preventDefault();

        if (!newComment.trim()){
            return;
        }

        try{
            setSubmittingComment(true);
            setCommentsError('');

            const response = await api.post(`/tickets/${ticket.id}/comments`,
                {
                    content: newComment.trim()
                }
            );

            setComments((previous) => [
                ...previous,
                response.data.comment
            ]);

            setNewComment('');

        } catch (error){
            setCommentsError(error.response?.data?.message || 'Failed to add comment');
        } finally{
            setSubmittingComment(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-xl">
                <div className="mb-5 flex items-center justify-between">
                    <h2 className="text-xl font-bold">
                        Ticket Details
                    </h2>
                    <div className="flex gap-2">
                        <button onClick={() => setIsEditing(true)}
                            className="rounded-lg bg-blue-600 px-3 py-1 text-white hover:bg-blue-700">
                            Edit
                        </button>

                        <button
                            onClick={onClose}
                            className="rounded-lg px-3 py-1 text-gray-500 hover:bg-gray-100"
                        >
                            Close
                        </button>
                    </div>
                </div>
 
                <p className="mb-2 text-sm font-semibold text-blue-600">
                    {ticket.ticket_key}
                </p>

                {isEditing ? (
                    <form onSubmit={handleUpdate} className="space-y-4">
                        {error && (
                            <p className="text-sm text-red-600">{error}</p>
                        )}

                        <div>
                            <label className="mb-1 block text-sm font-medium">Title</label>
                            <input
                                type="text"
                                name="title"
                                value={formData.title}
                                onChange={handleChange}
                                required
                                className="w-full rounded-lg border p-2"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">Description</label>
                            <textarea
                                name="description"
                                value={formData.description}
                                onChange={handleChange}
                                rows="4"
                                className="w-full rounded-lg border p-2"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">Type</label>
                            <select
                                name="type"
                                value={formData.type}
                                onChange={handleChange}
                                className="w-full rounded-lg border p-2"
                            >
                                <option value="Task">Task</option>
                                <option value="Bug">Bug</option>
                                <option value="Story">Story</option>
                            </select>
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">Priority</label>
                            <select
                                name="priority"
                                value={formData.priority}
                                onChange={handleChange}
                                className="w-full rounded-lg border p-2"
                            >
                                <option value="Low">Low</option>
                                <option value="Medium">Medium</option>
                                <option value="High">High</option>
                            </select>
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium">Status</label>
                            <select
                                name="status"
                                value={formData.status}
                                onChange={handleChange}
                                className="w-full rounded-lg border p-2"
                            >
                                <option value="To Do">To Do</option>
                                <option value="In Progress">In Progress</option>
                                <option value="In Review">In Review</option>
                                <option value="Done">Done</option>
                            </select>
                        </div>

                        <div className="flex gap-3">
                            <button
                                type="submit"
                                disabled={saving}
                                className="rounded-lg bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
                            >
                                {saving ? 'Saving...' : 'Save Changes'}
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setIsEditing(false);
                                    setError('');
                                }}
                                className="rounded-lg border px-4 py-2"
                            >
                                Cancel
                            </button>
                        </div>                  
                    </form>
                ) : (
                    <div>

                        <h3 className="mb-4 text-2xl font-semibold text-gray-900">
                            {ticket.title}
                        </h3>

                        <div className="space-y-4">
                            <div>
                                <p className="text-sm font-medium text-gray-500">
                                    Descriptiom
                                </p>

                                <p className="mt-1 text-gray-800">
                                    {ticket.description || 'No description provided'}
                                </p>
                            </div>

                            <div>
                                <p className="text-sm font-medium text-gray-500">
                                    Type
                                </p>

                                <p className="mt-1 text-gray-800">
                                    {ticket.type}
                                </p>
                            </div>

                            <div>
                                <p className="text-sm font-medium text-gray-500">
                                    Priority
                                </p>

                                <p className="mt-1 text-gray-800">
                                    {ticket.priority}
                                </p>
                            </div>

                            <div>
                                <p className="text-sm font-medium text-gray-500">
                                    Status
                                </p>

                                <p className="mt-1 text-gray-800">
                                    {ticket.status}
                                </p>
                            </div>

                            <div>
                                <p className="text-sm font-medium text-gray-500">
                                    Assignee
                                </p>

                                <p className="mt-1 text-gray-800">
                                    {ticket.assignee_name || 'Unassigned'}
                                </p>
                            </div>
                            
                            <div className="border-t pt-5">
                                <h3 className="mb-4 text-lg font-semibold text-gray-900">
                                    Comments ({comments.length})
                                </h3>
                                {commentsLoading ? (
                                    <p className="text-sm text-gray-500">
                                        Loading comments...
                                    </p>
                                ) : commentsError ? (
                                    <p className="text-sm text-red-600">
                                        {commentsError}
                                    </p>
                                ) : comments.length === 0 ? (
                                    <p className="text-sm text-gray-500">
                                        No comments yet.
                                    </p>
                                ) : (
                                    <div className="space-y-4">
                                        {comments.map((comment) => (
                                            <div
                                                key={comment.id}
                                                className="rounded-lg bg-gray-50 p-3"
                                            >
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
                                        {submittingComment ? 'Posting...' : 'Add Comment'}
                                    </button>
                                </form>

                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}



export default TicketDetails;