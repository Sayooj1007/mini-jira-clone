function TicketFilters({ filters, setFilters, members, searchInput, setSearchInput }) {
  const handleChange = (field, value) => {
    setFilters((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const clearFilters = () => {
    setFilters({
      label: "",
      due_from: "",
      due_to: "",
      status: "",
      priority: "",
      type: "",
      assignee_id: "",
      search: "",
    });
  };

  return (
    <div className="mb-6 rounded-lg border bg-white p-4 shadow-sm">
      <h2 className="mb-4 font-semibold text-gray-800">Filter Tickets</h2>
      {/* Search */}
      <div className="mb-4">
        <label className="mb-1 block text-sm font-medium text-gray-700">
          Search Tickets
        </label>
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search by title or description..."
          className="w-full rounded-lg border p-2"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-3">
        {/* Label */}
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Label
          </label>
          <input
            type="text"
            value={filters.label}
            onChange={(e) => handleChange("label", e.target.value)}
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
            onChange={(e) => handleChange("due_from", e.target.value)}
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
            onChange={(e) => handleChange("due_to", e.target.value)}
            className="w-full rounded-lg border p-2"
          />
        </div>

        {/* Status */}
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Status
          </label>
          <select
            value={filters.status}
            onChange={(e) => handleChange("status", e.target.value)}
            className="w-full rounded-lg border p-2"
          >
            <option value="">All Statuses</option>
            <option value="To Do">To Do</option>
            <option value="In Progress">In Progress</option>
            <option value="In Review">In Review</option>
            <option value="Done">Done</option>
          </select>
        </div>

        {/* Priority */}
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Priority
          </label>
          <select
            value={filters.priority}
            onChange={(e) => handleChange("priority", e.target.value)}
            className="w-full rounded-lg border p-2"
          >
            <option value="">All Priorities</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
          </select>
        </div>

        {/* Type */}
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Type
          </label>
          <select
            value={filters.type}
            onChange={(e) => handleChange("type", e.target.value)}
            className="w-full rounded-lg border p-2"
          >
            <option value="">All Types</option>
            <option value="Task">Task</option>
            <option value="Bug">Bug</option>
            <option value="Story">Story</option>
          </select>
        </div>

        {/* Assignee */}
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Assignee
          </label>
          <select
            value={filters.assignee_id}
            onChange={(e) => handleChange("assignee_id", e.target.value)}
            className="w-full rounded-lg border p-2"
          >
            <option value="">All Assignees</option>
            {members.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name} ({member.role})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 flex justify-end">
        <button
          type="button"
          onClick={clearFilters}
          className="rounded-lg border px-4 py-2 text-sm hover:bg-gray-100"
        >
          Clear Filters
        </button>
      </div>
    </div>
  );
}

export default TicketFilters;
