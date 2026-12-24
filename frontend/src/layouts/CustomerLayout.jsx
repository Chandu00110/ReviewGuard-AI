import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { LogOut, Package, MessageSquareText, CircleUserRound } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function CustomerLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  async function signOut() { await logout(); navigate("/login", { replace: true }); }
  const navClass = ({ isActive }) => `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${isActive ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100"}`;
  return <div className="min-h-screen bg-slate-50"><header className="sticky top-0 z-20 border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6"><div><p className="font-bold text-slate-900">ReviewGuard AI</p><p className="text-xs text-slate-500">Customer review intelligence</p></div><nav className="flex items-center gap-1"><NavLink to="/customer" end className={navClass}><Package size={16}/> Products</NavLink><NavLink to="/customer/my-reviews" className={navClass}><MessageSquareText size={16}/> My reviews</NavLink><NavLink to="/customer/profile" className={navClass}><CircleUserRound size={16}/> Profile</NavLink></nav><div className="flex items-center gap-3"><span className="hidden text-sm text-slate-600 sm:inline">{user?.full_name}</span><button onClick={signOut} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"><LogOut size={16}/><span className="hidden sm:inline">Sign out</span></button></div></div></header><main className="mx-auto max-w-7xl px-4 py-8 sm:px-6"><Outlet/></main></div>;
}
