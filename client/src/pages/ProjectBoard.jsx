import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../services/api";
import CreateTicket from "../components/CreateTicket";
import TicketDetails from "../components/TicketDetails";

function ProjectBoard() {
  const { projectId } = useParams();

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [draggedTicketId, setDraggedTicketId] = useState(null);
  const [moveError, setMoveError] = useState("");
  const [movingTicketId, setMovingTicketId] = useState(null);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [filters, setFilters] = useState({
    label: "",
    due_from: "",
    due_to: "",
    status: "",
    priority: "",
    type: "",
  });

  const statuses = ["To Do", "In Progress", "In Review", "Done"];

  useEffect(() => {
    const fetchTickets = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get(`/tickets/project/${projectId}`, {
          params: {
            page: 1,
            limit: 100,
            ...(filters.label && { label: filters.label }),
            ...(filters.due_from && { due_from: filters.due_from }),
            ...(filters.due_to && { due_to: filters.due_to }),
            ...(filters.status && { status: filters.status }),
            ...(filters.priority && { priority: filters.priority }),
            ...(filters.type && { type: filters.type }),
          },
        });

        setTickets(response.data.tickets);
      } catch (error) {
        setError(
          error.response?.data?.message || "Failed to load project tickets",
        );
      } finally {
        setLoading(false);
        setHasLoaded(true);
      }
    };

    fetchTickets();
  }, [projectId, filters]);

  if (loading && !hasLoaded) {
    return <p>Loading tickets...</p>;
  }

  if (error) {
    return <p>{error}</p>;
  }

  const getPriorityStyle = (priority) => {
    switch (priority) {
      case "High":
        return "bg-red-100 text-red-700";
      case "Medium":
        return "bg-yellow-100 text-yellow-700";
      case "Low":
        return "bg-green-100 text-green-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const handleDrop = async (newStatus) => {
    if (!draggedTicketId) return;

    const draggedTicket = tickets.find(
      (ticket) => ticket.id === draggedTicketId,
    );

    if (!draggedTicket || draggedTicket.status === newStatus) {
      setDraggedTicketId(null);
      return;
    }

    try {
      setMovingTicketId(draggedTicketId);
      setMoveError("");

      const response = await api.patch(`/tickets/${draggedTicketId}`, {
        status: newStatus,
        version: draggedTicket.version,
      });

      const updatedTicket = response.data.ticket;

      setTickets((previous) =>
        previous.map((ticket) =>
          ticket.id === updatedTicket.id
            ? { ...ticket, ...updatedTicket }
            : ticket,
        ),
      );

      setSelectedTicket((previous) =>
        previous?.id === updatedTicket.id
          ? { ...previous, ...updatedTicket }
          : previous,
      );
    } catch (error) {
      setMoveError(
        error.response?.data?.message ||
          "Unable to move ticket. Please try again.",
      );
    } finally {
      setDraggedTicketId(null);
      setMovingTicketId(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <h1 className="mb-2 text-2xl font-bold">Project Board</h1>

      <p className="mb-6 text-gray-600">
        Project ID: {projectId} | Total Tickets: {tickets.length}
      </p>

      <button
        onClick={() => setShowCreateForm(true)}
        className="mb-6 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
      >
        + Create Ticket
      </button>
      <div className="mb-6 rounded-lg border bg-white p-4 shadow-sm">
        <h2 className="mb-4 font-semibold text-gray-800">Filter Tickets</h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-3">
          {/* Label Filter */}
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Label
            </label>

            <input
              type="text"
              value={filters.label}
              onChange={(e) =>
                setFilters((previous) => ({
                  ...previous,
                  label: e.target.value,
                }))
              }
              placeholder="e.g. bug, frontend"
              className="w-full rounded-lg border p-2"
            />
          </div>

          {/* Due From */}
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Due From
            </label>

            <input
              type="date"
              value={filters.due_from}
              onChange={(e) =>
                setFilters((previous) => ({
                  ...previous,
                  due_from: e.target.value,
                }))
              }
              className="w-full rounded-lg border p-2"
            />
          </div>

          {/* Due To */}
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Due To
            </label>

            <input
              type="date"
              value={filters.due_to}
              onChange={(e) =>
                setFilters((previous) => ({
                  ...previous,
                  due_to: e.target.value,
                }))
              }
              className="w-full rounded-lg border p-2"
            />
          </div>

          {/* status */}
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Status
            </label>

            <select
              value={filters.status}
              onChange={(e) =>
                setFilters((previous) => ({
                  ...previous,
                  status: e.target.value,
                }))
              }
              className="w-full rounded-lg border p-2"
            >
              <option value="">All Statuses</option>
              <option value="To Do">To Do</option>
              <option value="In Progress">In Progress</option>
              <option value="In Review">In Review</option>
              <option value="Done">Done</option>
            </select>
          </div>

          {/*priority*/}
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Priority
            </label>

            <select
              value={filters.priority}
              onChange={(e) =>
                setFilters((previous) => ({
                  ...previous,
                  priority: e.target.value,
                }))
              }
              className="w-full rounded-lg border p-2"
            >
              <option value="">All Priorities</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </div>

          {/*Type*/}
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Type
            </label>

            <select
              value={filters.type}
              onChange={(e) =>
                setFilters((previous) => ({
                  ...previous,
                  type: e.target.value,
                }))
              }
              className="w-full rounded-lg border p-2"
            >
              <option value="">All Types</option>
              <option value="Task">Task</option>
              <option value="Bug">Bug</option>
              <option value="Story">Story</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() =>
              setFilters({
                label: "",
                due_from: "",
                due_to: "",
                status: "",
                priority: "",
                type: "",
              })
            }
            className="rounded-lg border px-4 py-2 text-sm hover:bg-gray-100"
          >
            Clear Filters
          </button>
        </div>
      </div>

      {showCreateForm && (
        <CreateTicket
          projectId={projectId}
          onTicketCreated={(newTicket) => {
            setTickets((previous) => [...previous, newTicket]);
          }}
          onClose={() => setShowCreateForm(false)}
        />
      )}
      {moveError && (
        <div className="mb-5 flex items-center justify-between rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <p>{moveError}</p>

          <button
            onClick={() => setMoveError("")}
            className="ml-3 font-semibold hover:text-red-900"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
        {statuses.map((status) => {
          const statusTickets = tickets.filter(
            (ticket) => ticket.status === status,
          );
          return (
            <div
              key={status}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
              }}
              onDrop={(e) => {
                e.preventDefault();
                handleDrop(status);
              }}
              className="rounded-lg bg-gray-200 p-4"
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-semibold text-gray-800">{status}</h2>

                <span className="rounded-full bg-white px-3 py-1 text-sm">
                  {statusTickets.length}
                </span>
              </div>

              <div className="space-y-3">
                {statusTickets.length === 0 ? (
                  <p className="text-sm text-gray-500">No Tickets</p>
                ) : (
                  statusTickets.map((ticket) => (
                    <div
                      key={ticket.id}
                      draggable={!movingTicketId}
                      onDragStart={(e) => {
                        e.stopPropagation();
                        setDraggedTicketId(ticket.id);
                        setMoveError("");
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData("text/plain", String(ticket.id));
                      }}
                      onDragEnd={() => setDraggedTicketId(null)}
                      onClick={() => setSelectedTicket(ticket)}
                      className={`cursor-grab rounded-lg border border-gray-200 bg-white p-4 shadow-sm transition hover:shadow-md active:cursor-grabbing ${
                        draggedTicketId === ticket.id ? "opacity-50" : ""
                      }`}
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-xs font-semibold text-blue-600">
                          {ticket.ticket_key}
                        </span>
                        <span
                          className={`rounded-full px-2 py-1 text-xs font-medium ${getPriorityStyle(ticket.priority)}`}
                        >
                          {ticket.priority}
                        </span>
                      </div>

                      <h3 className="mb-3 font-medium text-gray-900">
                        {ticket.title}
                      </h3>

                      <div className="mb-3">
                        <span className="rounded-lg bg-gray-100 px-2 py-1 text-xs text-gray-700">
                          {ticket.type}
                        </span>
                      </div>

                      <div className="border-t border-gray-100 pt-3">
                        <p className="text-xs text-gray-500">Assignee</p>
                        <p className="mt-1 text-sm font-medium text-gray-700">
                          {ticket.assignee_name || "Unassigned"}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
      {selectedTicket && (
        <TicketDetails
          key={selectedTicket.id}
          ticket={selectedTicket}
          onClose={() => setSelectedTicket(null)}
          onTicketUpdated={(updatedTicket) => {
            setTickets((previous) =>
              previous.map((ticket) =>
                ticket.id === updatedTicket.id
                  ? { ...ticket, ...updatedTicket }
                  : ticket,
              ),
            );

            setSelectedTicket((previous) => ({
              ...previous,
              ...updatedTicket,
            }));
          }}
          onSubtaskCreated={(newSubtask) => {
            setTickets((previous) => [...previous, newSubtask]);
          }}
        />
      )}
    </div>
  );
}

export default ProjectBoard;
