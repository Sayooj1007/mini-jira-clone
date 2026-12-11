import { useState } from "react";
import api from "../services/api";

function CreateProject({ onProjectCreated, onCancel }) {
  const [formData, setFormData] = useState({
    name: "",
    Project_key: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: name === "project_key" ? value.toUpperCase() : value,
    }));
  };
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");

      const response = await api.post("/projects", formData);

      onProjectCreated(response.data.project);
    } catch (error) {
      setError(error.response?.data?.message || "Failed to create project");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <p className="text-sm text-red-600">{error}</p>}

      <div>
        <label className="mb-1 block text-sm font-medium">Project Name</label>

        <input
          type="text"
          name="name"
          value={formData.name}
          onChange={handleChange}
          placeholder="Payment Management"
          required
          maxLength={100}
          className="w-full rounded-lg border p-2"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Project Key</label>

        <input
          type="text"
          name="project_key"
          value={formData.project_key}
          onChange={handleChange}
          placeholder="PAY"
          required
          maxLength={10}
          className="w-full rounded-lg border p-2 uppercase"
        />

        <p className="mt-1 text-xs text-gray-500">
          Short identifier used for tickets, such as PAY-1.
        </p>
      </div>

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? "Creating..." : "Create Project"}
        </button>

        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border px-4 py-2"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export default CreateProject;