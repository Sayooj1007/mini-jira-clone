import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../services/api";
import ProjectMembers from "../components/ProjectMember";

function ProjectMembersPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();

  const [members, setMembers] = useState([]);
  const [currentUserRole, setCurrentUserRole] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

const handleAddMember = async (email, role) => {
  try {
    await api.post(`/projects/${projectId}/members`, {
      email,
      role,
    });

    const response = await api.get(`/projects/${projectId}/members`);
    setMembers(response.data.members);

    alert("Member added successfully!");
  } catch (error) {
    alert(error.response?.data?.message || "Failed to add member");
  }
};

  useEffect(() => {
    const fetchMembers = async () => {
      try {
        const response = await api.get(`/projects/${projectId}/members`);

        setMembers(response.data.members);

        const token = localStorage.getItem("token");
        const currentUserId = Number(
          JSON.parse(atob(token.split(".")[1])).userId,
        );

        const currentUser = response.data.members.find(
          (member) => member.id === currentUserId,
        );

        setCurrentUserRole(currentUser?.role || "");
      } catch (error) {
        setError(
          error.response?.data?.message || "Failed to load project members",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchMembers();
  }, [projectId]);

  if (loading) {
    return <p className="p-6">Loading project members...</p>;
  }

  if (error) {
    return <p className="p-6 text-red-600">{error}</p>;
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Project Members</h1>

        <button
          onClick={() => navigate(`/projects/${projectId}`)}
          className="rounded-lg bg-gray-700 px-4 py-2 text-white hover:bg-gray-800"
        >
          Back to Board
        </button>
      </div>

      <ProjectMembers members={members} currentUserRole={currentUserRole} onAddMember={handleAddMember}/>
    </div>
  );
}

export default ProjectMembersPage;
