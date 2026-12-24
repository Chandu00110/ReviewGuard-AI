import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  if (user) return <Navigate to={user.role === "business" ? "/" : "/customer"} replace />;

  async function submit(event) {
    event.preventDefault();
    setSaving(true); setError("");
    try {
      const loggedIn = await login(form);
      const fallback = loggedIn.role === "business" ? "/" : "/customer";
      navigate(location.state?.from || fallback, { replace: true });
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to sign in. Please try again.");
    } finally { setSaving(false); }
  }

  return <AuthShell title="Welcome back" subtitle="Sign in to your ReviewGuard AI account">
    <form onSubmit={submit} className="space-y-4">
      <Field label="Email address"><input type="email" autoComplete="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className={inputClass} placeholder="you@example.com" /></Field>
      <Field label="Password"><input type="password" autoComplete="current-password" required value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} className={inputClass} placeholder="Your password" /></Field>
      {error && <ErrorText>{error}</ErrorText>}
      <button disabled={saving} className={primaryButton}>{saving ? "Signing in..." : "Sign in"}</button>
    </form>
    <p className="mt-6 text-center text-sm text-slate-600">Don't have an account? <Link className="font-semibold text-indigo-600" to="/register">Create account</Link></p>
  </AuthShell>;
}

export function AuthShell({ title, subtitle, children }) {
  return <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10"><div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9"><div className="mb-7 flex items-center gap-3"><div className="rounded-xl bg-indigo-600 p-3 text-white"><ShieldCheck size={24} /></div><div><p className="font-bold text-slate-900">ReviewGuard AI</p><p className="text-xs text-slate-500">Product Review Intelligence</p></div></div><h1 className="text-2xl font-bold text-slate-900">{title}</h1><p className="mt-1 mb-7 text-sm text-slate-500">{subtitle}</p>{children}</div></div>;
}
export function Field({ label, children }) { return <label className="block"><span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>{children}</label>; }
export const inputClass = "w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";
export const primaryButton = "w-full rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60";
export function ErrorText({ children }) { return <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{children}</p>; }
