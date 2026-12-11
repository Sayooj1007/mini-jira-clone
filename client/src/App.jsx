import {BrowserRouter, Routes, Route} from 'react-router-dom';
import SignIn from './components/SignIn'
import SignUp from './components/SignUp'
import ProjectedRoute from './components/ProjectedRoute';
import { useNavigate } from 'react-router-dom';
import Projects from './pages/Projects';
import ProjectBoard from './pages/ProjectBoard';
import ProjectMembersPage from './pages/ProjectMembersPage';

function Dashboard(){
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  return(
    <div>
      <h1>Welcome to Mini Jira Dashboard</h1>
      <button onClick={handleLogout} className='rounded-lg bg-red-500 py-2 px-3'>
        Logout
      </button>
    </div>
  );
}

function App() {

  return(
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<SignIn/>} />
        <Route path="/login" element={<SignIn/>} />
        <Route path="/signup" element={<SignUp/>}/>

        <Route element={<ProjectedRoute/>}>
          <Route path="/dashboard" element={<Dashboard/>}/>
          <Route path="/projects" element={<Projects/>}/>
          <Route path="/projects/:projectId" element={<ProjectBoard/>}/>
          <Route path='/projects/:projectId/members' element={<ProjectMembersPage/>}/>
        </Route>

      </Routes>
    </BrowserRouter>
  )
}

export default App
