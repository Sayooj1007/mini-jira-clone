import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import CreateProject from "../components/CreateProject";

const Projects = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);

  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  }

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const response = await api.get("/projects");
        setProjects(response.data.projects);
      } catch (error) {
        setError(error.response?.data?.message || "Failed  to load projects");
      } finally {
        setLoading(false);
      }
    };
    fetchProjects();
  }, []);

  if (loading) {
    return <p className="p-6">Loading projects...</p>;
  }

  if (error) {
    return <p className="p-6 text-red-600">{error}</p>;
  }

  return (
    <div className="min-h-screen bg-gray-100 p-8">
        <div className="mb-6 flex items-center justify-between">
            <h1 className="text-3xl font-bold">My Projects</h1>
            <button onClick={handleLogout} className="rounded-lg bg-red-600 px-4 py-2 text-white hover:bg-red-700">Logout</button>
        </div>
      <button
        onClick={() => setShowCreateForm(true)}
        className="mb-6 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
      >+ Create Project
      </button>
      {showCreateForm && (<div className="mb-6 max-w-lg rounded-lg bg-white p-6 shadow">
        <h2 className="mb-4 text-xl font-semibold">
            Create New Project
        </h2>
        <CreateProject
            onProjectCreated={(newProject) => {
                setProjects((previous) => [...previous, newProject]);
                setShowCreateForm(false);
            }}
            onCancel={() => setShowCreateForm(false)}
        />
      </div>)}
      {projects.length === 0 ? (
        <p>You are not a member of any projects.</p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <div key={project.id} className="rounded-lg bg-white p-5 shadow">
              <h2 className="text-xl font-semibold">{project.name}</h2>
              <p className="mt-2 text-sm text-gray-500">
                Your Role: {project.role}
              </p>

              <button
                onClick={() => navigate(`/projects/${project.id}`)}
                className="mt-4 rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
              >
                Open Project
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Projects;
