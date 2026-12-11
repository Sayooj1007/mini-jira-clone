import { useState } from "react";

function ProjectMembers({
  members,
  currentUserRole,
  onAddMember,
  onRemoveMember,
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("Member");

  const isAdmin = currentUserRole === "Admin";

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!email.trim()) {
      alert("Please enter an email address");
      return;
    }

    onAddMember(email.trim(), role);
    setEmail("");
    setRole("Member");
    setShowAddForm(false);
  };

  return (
    <div className="mb-6 rounded-lg border bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold">Project Members</h2>

        {isAdmin && (
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
          >
            {showAddForm ? "Cancel" : "+ Add Member"}
          </button>
        )}
      </div>

      {showAddForm && isAdmin && (
        <form onSubmit={handleSubmit} className="mb-6 space-y-3">
          <div>
            <label className="mb-1 block text-sm font-medium">
              Member Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter registered user's email"
              className="w-full rounded border px-3 py-2"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Project Role
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full rounded border px-3 py-2"
            >
              <option value="Member">Member</option>
              <option value="Viewer">Viewer</option>
              <option value="Admin">Admin</option>
            </select>
          </div>

          <button
            type="submit"
            className="rounded bg-green-600 px-4 py-2 text-white hover:bg-green-700"
          >
            Add Member
          </button>
        </form>
      )}

      <div className="space-y-3">
        {members.map((member) => (
          <div
            key={member.id}
            className="flex items-center justify-between rounded border p-3"
          >
            <div>
              <p className="font-medium">{member.name}</p>
              <p className="text-sm text-gray-500">{member.email}</p>
            </div>

            <div className="flex items-center gap-3">
              <span className="rounded bg-gray-100 px-3 py-1 text-sm">
                {member.role}
              </span>

              {isAdmin && (
                <button
                  onClick={() => onRemoveMember(member.id)}
                  className="text-sm text-red-600 hover:underline"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default ProjectMembers;
