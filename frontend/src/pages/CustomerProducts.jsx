import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Package } from "lucide-react";
import api from "../services/api";

export default function CustomerProducts() {
  const [search, setSearch] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true); setError("");
      try {
        const { data } = await api.get("/products", { params: { search: search.trim() || undefined, page: 1, page_size: 24 } });
        if (active) setItems(data.items || []);
      } catch (err) {
        if (active) setError(err.response?.data?.detail || "Unable to load products.");
      } finally { if (active) setLoading(false); }
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [search]);

  return <div className="space-y-6"><div><p className="text-sm font-semibold text-indigo-600">Discover</p><h1 className="mt-1 text-3xl font-bold text-slate-900">Explore products</h1><p className="mt-2 text-slate-600">Read customer feedback, understand product sentiment and make informed decisions.</p></div><div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"><Search className="text-slate-400" size={19}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search product, brand or category..." className="w-full bg-transparent text-sm outline-none"/></div>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {loading ? <p className="py-12 text-center text-sm text-slate-500">Loading products...</p> : items.length === 0 ? <div className="rounded-xl border border-dashed bg-white p-12 text-center"><Package className="mx-auto text-slate-400"/><h2 className="mt-3 font-semibold">No products found</h2><p className="mt-1 text-sm text-slate-500">Try a different search term.</p></div> : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{items.map(product => <article key={product.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="flex h-40 items-center justify-center bg-slate-100">{product.image_url ? <img src={product.image_url} alt={product.name} className="h-full w-full object-cover"/> : <Package size={42} className="text-slate-300"/>}</div><div className="p-5"><p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">{product.brand || product.category || "Product"}</p><h2 className="mt-1 text-lg font-bold text-slate-900">{product.name}</h2><p className="mt-2 line-clamp-2 min-h-10 text-sm text-slate-600">{product.description || "Explore customer reviews and product insights."}</p><Link to={`/customer/products/${product.id}`} className="mt-4 inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">View product insights</Link></div></article>)}</div>}</div>;
}
