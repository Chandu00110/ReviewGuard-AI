import { useState } from "react";
import { useAuth } from "../context/AuthContext";

const fieldClass = "w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-indigo-500";

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function submit(event) {
    event.preventDefault(); setSaving(true); setMessage(""); setError("");
    const payload = {};
    if (fullName.trim() !== user?.full_name) payload.full_name = fullName.trim();
    if (newPassword) { payload.current_password = currentPassword; payload.new_password = newPassword; }
    if (Object.keys(payload).length === 0) { setError("There are no changes to save."); setSaving(false); return; }
    try {
      await updateProfile(payload);
      setCurrentPassword(""); setNewPassword(""); setMessage("Profile updated successfully.");
    } catch (err) { setError(err.response?.data?.detail || "Unable to update profile."); }
    finally { setSaving(false); }
  }
  return <div className="mx-auto max-w-2xl space-y-6"><div><p className="text-sm font-semibold text-indigo-600">Account settings</p><h1 className="mt-1 text-2xl font-bold">My profile</h1><p className="mt-1 text-sm text-slate-500">Update your account name or change your password.</p></div><form onSubmit={submit} className="space-y-5 rounded-xl border bg-white p-6"><div><label className="mb-1.5 block text-sm font-medium">Full name</label><input className={fieldClass} required minLength={2} maxLength={150} value={fullName} onChange={e => setFullName(e.target.value)}/></div><div><label className="mb-1.5 block text-sm font-medium">Email address</label><input className={`${fieldClass} bg-slate-50`} value={user?.email || ""} disabled/><p className="mt-1 text-xs text-slate-500">Email address cannot currently be changed.</p></div><div><label className="mb-1.5 block text-sm font-medium">Account type</label><input className={`${fieldClass} bg-slate-50 capitalize`} value={user?.role || ""} disabled/></div><div className="border-t pt-5"><h2 className="font-semibold">Change password</h2><p className="mt-1 text-xs text-slate-500">Leave both password fields blank if you do not want to change it.</p><div className="mt-3 space-y-3"><div><label className="mb-1.5 block text-sm font-medium">Current password</label><input className={fieldClass} type="password" autoComplete="current-password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)}/></div><div><label className="mb-1.5 block text-sm font-medium">New password</label><input className={fieldClass} type="password" minLength={10} maxLength={128} autoComplete="new-password" value={newPassword} onChange={e => setNewPassword(e.target.value)}/><p className="mt-1 text-xs text-slate-500">At least 10 characters, including a letter and a number.</p></div></div></div>{error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}{message && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}<button disabled={saving} className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Saving..." : "Save changes"}</button></form></div>;
}
