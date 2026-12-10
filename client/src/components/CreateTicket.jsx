import { useState } from "react";
import api from "../services/api";

function CreateTicket({ projectId, onTicketCreated, onClose}){
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        type: 'Task',
        priority: 'Medium'
    });

    const [creating, setCreating] = useState(false);
    const [error, setError] = useState('');

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));
    } ;

    const handleSubmit = async (e) => {
        e.preventDefault();

        try{
            setCreating(true);
            setError('');

            const response = await api.post('/tickets',{
                project_id: Number(projectId),
                ...formData
            });

            onTicketCreated(response.data.ticket);
            onClose();

        } catch (error){
            setError(error.response?.data?.message || 'Failed to create ticket');
        }finally{
            setCreating(false);
        }
    };

    return (
        <div className="mb-6 rounded-lg border bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold">
                Create New Ticket
            </h2>
            {error && (
                <p className="mb-3 text-sm text-red-600">
                    {error}
                </p>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
                <input
                type="text"
                name="title"
                placeholder="Ticket title"
                value={formData.title}
                onChange={handleChange}
                required
                className="w-full rounded-lg border p-2"
                />

                <textarea
                name="description"
                placeholder="Ticket description"
                value={formData.description}
                onChange={handleChange}
                className="w-full rounded-lg border p-2"
                row="3"
                />

                <select
                name="type"
                value={formData.type}
                onChange={handleChange}
                className="w-full rounded-lg border p-2"
                >
                    <option value="Task">Task</option>
                    <option value="Bug">Bug</option>
                    <option value="story">Story</option>
                </select>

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

                <div className="flex gap-3">
                    <button
                    type="submit"
                    disabled={creating}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                        {creating ? 'Creating...' : 'Create Ticket'}
                    </button>

                    <button
                    type="button"
                    onClick={onClose}
                    className="rounded-lg border px-4 py-2"
                    >
                        Cancel
                    </button>
                </div>
            </form>
        </div>
    );
}

export default CreateTicket;