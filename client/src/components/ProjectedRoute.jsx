import { Navigate, Outlet, replace } from "react-router-dom";

function ProjectedRoute() {
    const token = localStorage.getItem('token');

    if (!token){
        return <Navigate to="/login" replace/>;
    }

    return <Outlet/>;
}

export default ProjectedRoute;