import { Navigate, Route, Routes } from "react-router-dom";
import SiteLayout from "./components/SiteLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import Home from "./pages/Home";
import RoleSelect from "./pages/RoleSelect";
import AuthPage from "./pages/AuthPage";
import Dashboard from "./pages/Dashboard";
import { useAuth } from "./context/AuthContext";
function DashboardGate(){const {user}=useAuth();return user?<Navigate to={`/dashboard/${user.role}`} replace/>:<Navigate to="/roles" replace/>;}
export default function App(){return <SiteLayout><Routes><Route path="/" element={<Home/>}/><Route path="/roles" element={<RoleSelect/>}/><Route path="/auth/:role" element={<AuthPage/>}/>{["doctor","receptionist","patient"].map(role=><Route key={role} path={`/dashboard/${role}`} element={<ProtectedRoute roles={[role]}><Dashboard/></ProtectedRoute>}/>)}<Route path="/dashboard" element={<DashboardGate/>}/><Route path="*" element={<Navigate to="/" replace/>}/></Routes></SiteLayout>;}
