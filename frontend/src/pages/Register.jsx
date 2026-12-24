import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { AuthShell, ErrorText, Field, inputClass, primaryButton } from "./Login";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: "", email: "", password: "", role: "customer", organization_name: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  if (user) return <Navigate to={user.role === "business" ? "/" : "/customer"} replace />;

  async function submit(event) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const payload = { ...form };
      if (payload.role === "customer") delete payload.organization_name;
      await register(payload);
      navigate(form.role === "business" ? "/" : "/customer", { replace: true });
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to create your account.");
    } finally { setSaving(false); }
  }

  return <AuthShell title="Create your account" subtitle="Join ReviewGuard AI and turn reviews into insights">
    <form onSubmit={submit} className="space-y-4">
      <Field label="Full name"><input className={inputClass} required minLength={2} maxLength={150} value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} /></Field>
      <Field label="Email address"><input className={inputClass} type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></Field>
      <Field label="Password"><input className={inputClass} type="password" required minLength={10} maxLength={128} autoComplete="new-password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /><span className="mt-1 block text-xs text-slate-500">Use at least 10 characters.</span></Field>
      <Field label="Account type"><select className={inputClass} value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}><option value="customer">Customer</option><option value="business">Business</option></select></Field>
      {form.role === "business" && <Field label="Organization name"><input className={inputClass} required minLength={2} maxLength={200} value={form.organization_name} onChange={e => setForm({ ...form, organization_name: e.target.value })} placeholder="Your business name" /></Field>}
      {error && <ErrorText>{error}</ErrorText>}
      <button disabled={saving} className={primaryButton}>{saving ? "Creating account..." : "Create account"}</button>
    </form>
    <p className="mt-6 text-center text-sm text-slate-600">Already registered? <Link className="font-semibold text-indigo-600" to="/login">Sign in</Link></p>
  </AuthShell>;
}
