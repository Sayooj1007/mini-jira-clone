import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import api from "../services/api";
import CreateTicket from "../components/CreateTicket";
import TicketDetails from "../components/TicketDetails";
import TicketFilters from "../components/TicketFilters";

function ProjectBoard() {
  const { projectId } = useParams();
  const navigate = useNavigate();

  const [searchParams, setSearchParams] = useSearchParams();

  const currentPage = Math.max(1, Number(searchParams.get("page")) || 1);

  const ticketsPerPage = Math.min(
    100,
    Math.max(1, Number(searchParams.get("limit")) || 20),
  );

  const [tickets, setTickets] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalTickets, setTotalTickets] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showCreateForm, setShowCreateForm] = useState(false);

  const [selectedTicket, setSelectedTicket] = useState(null);
  const [draggedTicketId, setDraggedTicketId] = useState(null);
  const [moveError, setMoveError] = useState("");
  const [movingTicketId, setMovingTicketId] = useState(null);
  const [hasLoaded, setHasLoaded] = useState(false);

  const [members, setMembers] = useState([]);
  const [currentUserRole, setCurrentUserRole] = useState("");

  const [filters, setFilters] = useState({
    label: "",
    due_from: "",
    due_to: "",
    status: "",
    priority: "",
    type: "",
    assignee_id: "",
    search: "",
  });
  const [searchInput, setSearchInput] = useState("");

  const statuses = ["To Do", "In Progress", "In Review", "Done"];

  useEffect(() => {
    const fetchTickets = async () => {
      try {
        setLoading(true);
        setError("");
        const response = await api.get(`/tickets/project/${projectId}`, {
          params: {
            page: currentPage,
            limit: ticketsPerPage,
            ...(filters.label && { label: filters.label }),
            ...(filters.due_from && { due_from: filters.due_from }),
            ...(filters.due_to && { due_to: filters.due_to }),
            ...(filters.status && { status: filters.status }),
            ...(filters.priority && { priority: filters.priority }),
            ...(filters.type && { type: filters.type }),
            ...(filters.assignee_id && { assignee_id: filters.assignee_id }),
            ...(filters.search && { search: filters.search }),
          },
        });

        setTickets(response.data.tickets);
        setTotalTickets(response.data.pagination.total);
        setTotalPages(Math.max(1, response.data.pagination.totalPages));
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
  }, [projectId, filters, currentPage]);

  useEffect(() => {
    const fetchMembers = async () => {
      try {
        const response = await api.get(`/projects/${projectId}/members`);

        setMembers(response.data.members);

        const currentUserId = Number(
          JSON.parse(atob(localStorage.getItem("token").split(".")[1])).userId,
        );

        const currentUser = response.data.members.find(
          (member) => member.id === currentUserId,
        );

        setCurrentUserRole(currentUser?.role || "");
      } catch (error) {
        console.error(
          "Failed to fetch project members:",
          error.response?.data?.message || error.message,
        );
      }
    };

    fetchMembers();
  }, [projectId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((previous) => ({
        ...previous,
        search: searchInput,
      }));
    }, 500);

    return () => clearTimeout(timer);
  }, [searchInput, setFilters]);

  useEffect(() => {
    if (currentPage !== 1) {
      setSearchParams((previous) => {
        const updated = new URLSearchParams(previous);
        updated.set("page", "1");
        return updated;
      });
    }
  }, [filters]);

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

  const handleRemoveMember = async (userId) => {
    const confirmed = window.confirm(
      "Are you sure you want to remove this member?",
    );

    if (!confirmed) return;

    try {
      await api.delete(`/projects/${projectId}/members/${userId}`);

      const response = await api.get(`/projects/${projectId}/members`);

      setMembers(response.data.members);

      const currentUserId = Number(
        JSON.parse(atob(localStorage.getItem("token").split(".")[1])).userId,
      );

      const currentUser = response.data.members.find(
        (member) => member.id === currentUserId,
      );

      setCurrentUserRole(currentUser?.role || "");
    } catch (error) {
      alert(error.response?.data?.message || "Failed to remove member");
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <h1 className="mb-2 text-2xl font-bold">Project Board</h1>

      <p className="mb-6 text-gray-600">
        Project ID: {projectId} | Total Tickets: {tickets.length}
      </p>
      <div className="flex items-start justify-items-start gap-2">
        {(currentUserRole === "Admin" || currentUserRole === "Member") && (
          <button
            onClick={() => setShowCreateForm(true)}
            className="mb-6 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            + Create Ticket
          </button>
        )}

        <button
          onClick={() => navigate(`/projects/${projectId}/members`)}
          className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
        >
          View Members
        </button>
      </div>
      <TicketFilters
        filters={filters}
        setFilters={setFilters}
        members={members}
        searchInput={searchInput}
        setSearchInput={setSearchInput}
      />

      {showCreateForm && (
        <CreateTicket
          projectId={projectId}
          members={members}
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

      <div className="mt-6 flex items-center justify-between rounded-lg bg-white p-4 shadow-sm">
        <p className="text-sm text-gray-600">
          Showing {tickets.length} tickets on page {currentPage} of {totalPages}{" "}
          ({totalTickets} total tickets)
        </p>

        <div className="flex gap-2">
          <button
            onClick={() => {
              setSearchParams((previous) => {
                const updated = new URLSearchParams(previous);
                updated.set("page", String(currentPage - 1));
                return updated;
              });
            }}
            disabled={currentPage === 1 || loading}
            className="rounded border px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
          >
            Previous
          </button>

          <span className="flex items-center px-3 text-sm font-medium">
            {currentPage} / {totalPages}
          </span>

          <button
            onClick={() => {
              setSearchParams((previous) => {
                const updated = new URLSearchParams(previous);
                updated.set("page", String(currentPage + 1));
                return updated;
              });
            }}
            disabled={currentPage >= totalPages || loading}
            className="rounded border px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>

      {selectedTicket && (
        <TicketDetails
          key={selectedTicket.id}
          ticket={selectedTicket}
          onClose={() => setSelectedTicket(null)}
          members={members}
          userRole={currentUserRole}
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
