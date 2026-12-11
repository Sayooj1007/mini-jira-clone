import { useState } from "react";
import api from "../services/api";
import TicketComments from "./TicketComments";
import TicketActivity from "./TicketActivity";
import CreateSubtask from "./CreateSubtask";

function TicketDetails({ ticket, members, userRole, onClose, onTicketUpdated, onSubtaskCreated }) {
  const [activeTab, setActiveTab] = useState("comments");
  const [isEditing, setIsEditing] = useState(false);
  const [showSubtaskForm, setShowSubtaskForm] = useState(false);
  const [formData, setFormData] = useState({
    title: ticket.title,
    description: ticket.description || "",
    type: ticket.type,
    priority: ticket.priority,
    status: ticket.status,
    assignee_id: ticket.assignee_id || "",
    labels: (ticket.labels || []).join(", "),
    due_date: ticket.due_date ? String(ticket.due_date).slice(0, 10) : "",
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleUpdate = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");

      const response = await api.patch(`/tickets/${ticket.id}`, {
        ...formData,
        assignee_id: formData.assignee_id ? Number(formData.assignee_id) : null,
        labels: formData.labels
          .split(",")
          .map((label) => label.trim())
          .filter((label) => label !== ""),
        due_date: formData.due_date || null,
        version: ticket.version,
      });

      onTicketUpdated(response.data.ticket);
      setIsEditing(false);
    } catch (error) {
      setError(error.response?.data?.message || "Failed to update ticket");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-2xl rounded-xl bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-bold">Ticket Details</h2>
          <div className="flex gap-2">
            {(userRole === "Admin" || userRole === "Member") && (
              <button
                onClick={() => setIsEditing(true)}
                className="rounded-lg bg-blue-600 px-3 py-1 text-white hover:bg-blue-700"
              >
                Edit
              </button>
            )}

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
            {error && <p className="text-sm text-red-600">{error}</p>}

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
              <label className="mb-1 block text-sm font-medium">
                Description
              </label>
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
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Assignee
              </label>

              <select
                name="assignee_id"
                value={formData.assignee_id}
                onChange={handleChange}
                className="w-full rounded-lg border p-2"
              >
                <option value="">Unassigned</option>

                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} ({member.role})
                  </option>
                ))}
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

            <div>
              <label className="mb-1 block text-sm font-medium">Labels</label>

              <input
                type="text"
                name="labels"
                value={formData.labels}
                onChange={handleChange}
                placeholder="frontend, ui, urgent"
                className="w-full rounded-lg border p-2"
              />
              <p className="mt-1 text-xs text-gray-500">
                Separate multiple labels with commas.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Due Date</label>

              <input
                type="date"
                name="due_date"
                value={formData.due_date}
                onChange={handleChange}
                className="w-full rounded-lg border p-2"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setError("");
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
                <p className="text-sm font-medium text-gray-500">Description</p>

                <p className="mt-1 text-gray-800">
                  {ticket.description || "No description provided"}
                </p>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-500">Type</p>

                <p className="mt-1 text-gray-800">{ticket.type}</p>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-500">Priority</p>

                <p className="mt-1 text-gray-800">{ticket.priority}</p>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-500">Status</p>

                <p className="mt-1 text-gray-800">{ticket.status}</p>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-500">Labels</p>

                <div className="mt-2 flex flex-wrap gap-2">
                  {ticket.labels?.length > 0 ? (
                    ticket.labels.map((label) => (
                      <span
                        key={label}
                        className="rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700"
                      >
                        {label}
                      </span>
                    ))
                  ) : (
                    <p className="text-gray-800">No labels</p>
                  )}
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-500">Due Date</p>

                <p className="mt-1 text-gray-800">
                  {ticket.due_date
                    ? String(ticket.due_date).slice(0, 10)
                    : "No due date"}
                </p>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-500">Assignee</p>

                <p className="mt-1 text-gray-800">
                  {ticket.assignee_name || "Unassigned"}
                </p>
              </div>
            </div>
            {(userRole === "Admin" || userRole === "Member") &&
              !ticket.parent_ticket_id && (
                <button
                  type="button"
                  onClick={() => setShowSubtaskForm((previous) => !previous)}
                  className="mt-4 rounded-md bg-purple-600 px-3 py-2 text-sm text-white hover:bg-purple-700"
                >
                  {showSubtaskForm ? "Cancel Subtask" : "Create Subtask"}
                </button>
              )}
            {showSubtaskForm && (
              <div className="mt-5 rounded-lg border border-gray-200 p-4">
                <h3 className="mb-3 font-semibold">Create Subtask</h3>
                <CreateSubtask
                  ticket={ticket}
                  onCancel={() => setShowSubtaskForm(false)}
                  onSubtaskCreated={(newSubtask) => {
                    setShowSubtaskForm(false);
                    onSubtaskCreated(newSubtask);
                  }}
                />
              </div>
            )}
            <div className="mt-6">
              <div>
                <button
                  type="button"
                  onClick={() => setActiveTab("comments")}
                  className={`px-4 py-2 text-sm font-medium ${
                    activeTab === "comments"
                      ? "border-b-2 border-blue-600 text-blue-600"
                      : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  Comments
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("activity")}
                  className={`px-4 py-2 text-sm font-medium ${
                    activeTab === "activity"
                      ? "border-b-2 border-blue-600 text-blue-600"
                      : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  Activity History
                </button>
              </div>
              <div>
                {activeTab === "comments" ? (
                  <TicketComments ticketId={ticket.id} />
                ) : (
                  <TicketActivity ticketId={ticket.id} />
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default TicketDetails;
