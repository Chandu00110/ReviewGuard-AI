import { useCallback, useEffect, useState } from "react";
import api from "../services/api";
import { Link } from "react-router-dom";

const fieldClass = "w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-indigo-500";

export default function MyReviews() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ title: "", content: "", rating: "5" });
  const [saving, setSaving] = useState(false);
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { const { data } = await api.get("/reviews/mine", { params: { page: 1, page_size: 100 } }); setItems(data.items || []); }
    catch (err) { setError(err.response?.data?.detail || "Unable to load your reviews."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  function startEdit(review) {
    setEditingId(review.id);
    setForm({ title: review.title || "", content: review.content, rating: String(review.rating) });
  }
  async function saveEdit(event) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      await api.patch(`/reviews/${editingId}`, { title: form.title.trim() || null, content: form.content.trim(), rating: Number(form.rating) });
      setEditingId(null); await load();
    } catch (err) { setError(err.response?.data?.detail || "Unable to update review."); }
    finally { setSaving(false); }
  }
  async function remove(id) {
    if (!window.confirm("Delete this review? This cannot be undone.")) return;
    try { await api.delete(`/reviews/${id}`); await load(); }
    catch (err) { setError(err.response?.data?.detail || "Unable to delete review."); }
  }
  return <div className="space-y-5"><div><h1 className="text-3xl font-bold">My reviews</h1><p className="mt-1 text-sm text-slate-600">View, edit or delete the reviews you have submitted.</p></div>{error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}{loading ? <p className="py-12 text-center text-slate-500">Loading...</p> : items.length === 0 ? <div className="rounded-xl border bg-white p-10 text-center"><p className="font-semibold">You haven't submitted any reviews.</p><Link to="/customer" className="mt-3 inline-block text-sm text-indigo-600">Browse products</Link></div> : <div className="space-y-4">{items.map(review => <article key={review.id} className="rounded-xl border bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><Link to={`/customer/products/${review.product_id}`} className="font-semibold text-indigo-700">Product #{review.product_id}</Link><p className="mt-1 text-sm font-medium">{review.title || "Your review"} · {review.rating}/5</p></div><div className="flex gap-3"><button onClick={() => startEdit(review)} className="text-sm font-medium text-indigo-600 hover:underline">Edit</button><button onClick={() => remove(review.id)} className="text-sm font-medium text-red-600 hover:underline">Delete</button></div></div>{editingId === review.id ? <form onSubmit={saveEdit} className="mt-4 space-y-3"><input className={fieldClass} value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="Review title" maxLength={255}/><textarea className={`${fieldClass} min-h-28`} required minLength={1} maxLength={10000} value={form.content} onChange={e => setForm({...form, content: e.target.value})}/><select className={fieldClass} value={form.rating} onChange={e => setForm({...form, rating: e.target.value})}>{[5,4,3,2,1].map(value => <option key={value} value={value}>{value} star{value > 1 ? "s" : ""}</option>)}</select><div className="flex gap-2"><button disabled={saving} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Saving..." : "Save changes"}</button><button type="button" onClick={() => setEditingId(null)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button></div></form> : <><p className="mt-3 text-sm leading-6 text-slate-700">{review.content}</p><p className="mt-2 text-xs text-slate-400">{new Date(review.created_at).toLocaleString()}</p></>}</article>)}</div>}</div>;
}
