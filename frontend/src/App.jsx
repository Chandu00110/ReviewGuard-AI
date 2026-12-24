import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./components/AppLayout";
import CustomerLayout from "./layouts/CustomerLayout";
import Dashboard from "./pages/Dashboard";
import Products from "./pages/Products";
import Reviews from "./pages/Reviews";
import Login from "./pages/Login";
import Register from "./pages/Register";
import CustomerProducts from "./pages/CustomerProducts";
import CustomerProductDetail from "./pages/CustomerProductDetail";
import MyReviews from "./pages/MyReviews";
import BusinessAIWorkbench from "./pages/BusinessAIWorkbench";
import OrganizationMembers from "./pages/OrganizationMembers";
import Profile from "./pages/Profile";
import ProductComparison from "./pages/ProductComparison";
import ReportExport from "./pages/ReportExport";
import { AuthProvider, useAuth } from "./context/AuthContext";

function LoadingScreen() {
  return <div className="flex min-h-screen items-center justify-center"><div className="text-center"><div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600"/><p className="mt-4 text-sm text-slate-500">Loading ReviewGuard AI...</p></div></div>;
}

function RequireAuth({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen/>;
  if (!user) return <Navigate to="/login" replace/>;
  if (role && user.role !== role) return <Navigate to={user.role === "business" ? "/" : "/customer"} replace/>;
  return children;
}

function AppRoutes() {
  const { user, organizations, setOrganizations, loading } = useAuth();
  const [selectedOrganization, setSelectedOrganization] = useState(null);

  useEffect(() => {
    if (user?.role !== "business") {
      setSelectedOrganization(null);
      return;
    }
    const savedId = Number(localStorage.getItem("reviewguard_org_id"));
    const saved = organizations.find(item => item.id === savedId);
    setSelectedOrganization(current => {
      if (current && organizations.some(item => item.id === current.id)) return organizations.find(item => item.id === current.id);
      return saved || organizations[0] || null;
    });
  }, [user, organizations]);

  useEffect(() => {
    if (selectedOrganization) localStorage.setItem("reviewguard_org_id", String(selectedOrganization.id));
  }, [selectedOrganization]);

  if (loading) return <LoadingScreen/>;

  return <Routes>
    <Route path="/login" element={user ? <Navigate to={user.role === "business" ? "/" : "/customer"} replace/> : <Login/>}/>
    <Route path="/register" element={user ? <Navigate to={user.role === "business" ? "/" : "/customer"} replace/> : <Register/>}/>

    <Route path="/" element={<RequireAuth role="business"><AppLayout organizations={organizations} selectedOrganization={selectedOrganization} setSelectedOrganization={setSelectedOrganization} setOrganizations={setOrganizations}/></RequireAuth>}>
      <Route index element={<Dashboard organizationId={selectedOrganization?.id}/>}/>
      <Route path="products" element={<Products/>}/>
      <Route path="reviews" element={<Reviews/>}/>
      <Route path="ai-insights" element={<BusinessAIWorkbench/>}/>
      <Route path="comparison" element={<ProductComparison organizationId={selectedOrganization?.id}/>}/>
      <Route path="reports" element={<ReportExport organizationId={selectedOrganization?.id}/>}/>
      <Route path="team" element={<OrganizationMembers/>}/>
      <Route path="profile" element={<Profile/>}/>
    </Route>

    <Route path="/customer" element={<RequireAuth role="customer"><CustomerLayout/></RequireAuth>}>
      <Route index element={<CustomerProducts/>}/>
      <Route path="products/:productId" element={<CustomerProductDetail/>}/>
      <Route path="my-reviews" element={<MyReviews/>}/>
      <Route path="profile" element={<Profile/>}/>
    </Route>

    <Route path="*" element={<div className="p-10 text-center"><h1 className="text-2xl font-bold">404 - Page not found</h1></div>}/>
  </Routes>;
}

export default function App() {
  return <AuthProvider><AppRoutes/></AuthProvider>;
}
