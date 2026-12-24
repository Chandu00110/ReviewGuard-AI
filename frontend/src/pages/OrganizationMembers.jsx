import { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { UserPlus, Users, Trash2 } from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function OrganizationMembers() {
  const { selectedOrganization } = useOutletContext();
  const { user } = useAuth();
  const [members, setMembers] = useState([]);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const load = useCallback(async () => {
    if (!selectedOrganization) return;
    try { const { data } = await api.get(`/organizations/${selectedOrganization.id}/members`); setMembers(data); }
    catch (err) { setError(err.response?.data?.detail || "Unable to load organization members."); }
  }, [selectedOrganization]);
  useEffect(() => { load(); }, [load]);
  async function addMember(event) {
    event.preventDefault(); setSaving(true); setError(""); setMessage("");
    try { await api.post(`/organizations/${selectedOrganization.id}/members`, { email }); setEmail(""); setMessage("Existing business user added successfully."); await load(); }
    catch (err) { setError(err.response?.data?.detail || "Unable to add member."); }
    finally { setSaving(false); }
  }
  async function removeMember(id) {
    if (!window.confirm("Remove this member from the organization?")) return;
    try { await api.delete(`/organizations/${selectedOrganization.id}/members/${id}`); await load(); }
    catch (err) { setError(err.response?.data?.detail || "Unable to remove member."); }
  }
  if (!selectedOrganization) return <p className="rounded-xl border bg-white p-8">Select an organization first.</p>;
  const isOwner = members.some(member => member.id === user?.id && member.membership_role === "owner");
  return <div className="space-y-6"><div><p className="text-sm font-semibold text-indigo-600">Workspace settings</p><h1 className="mt-1 text-2xl font-bold">Organization members</h1><p className="mt-1 text-sm text-slate-500">Manage access to {selectedOrganization.name}.</p></div>
    {isOwner && <form onSubmit={addMember} className="rounded-xl border bg-white p-5"><div className="flex items-center gap-2"><UserPlus className="text-indigo-600"/><h2 className="font-bold">Add an existing business user</h2></div><p className="mt-1 text-sm text-slate-500">The person must already have a ReviewGuard AI business account.</p><div className="mt-4 flex flex-col gap-3 sm:flex-row"><input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="member@example.com" className="flex-1 rounded-lg border px-3 py-2.5 text-sm"/><button disabled={saving} className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Adding..." : "Add member"}</button></div></form>}
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}{message && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}
    <section className="overflow-hidden rounded-xl border bg-white"><div className="flex items-center gap-2 border-b p-5"><Users className="text-slate-500"/><h2 className="font-bold">Members ({members.length})</h2></div>{members.map(member => <div key={member.id} className="flex flex-wrap items-center justify-between gap-3 border-b p-4 last:border-0"><div><p className="font-semibold">{member.full_name}</p><p className="text-sm text-slate-500">{member.email}</p></div><div className="flex items-center gap-3"><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium capitalize">{member.membership_role}</span>{isOwner && member.membership_role !== "owner" && <button onClick={() => removeMember(member.id)} className="rounded-lg p-2 text-red-600 hover:bg-red-50" aria-label={`Remove ${member.full_name}`}><Trash2 size={17}/></button>}</div></div>)}</section>
  </div>;
}
