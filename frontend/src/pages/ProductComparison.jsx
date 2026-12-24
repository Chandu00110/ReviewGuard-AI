import { useEffect, useMemo, useState } from "react";
import { AlertCircle, ArrowLeftRight, BarChart3, RefreshCw } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import { compareProducts } from "../services/comparisonService";
import { calculateCoverage, clampPercentage, formatPercentage } from "../utils/comparisonMetrics";

const pct = formatPercentage;

function MetricBar({ label, value, tone }) {
  const tones = { positive: "bg-emerald-500", neutral: "bg-amber-400", negative: "bg-rose-500" };
  return <div className="space-y-1"><div className="flex justify-between text-xs"><span className="capitalize text-slate-600">{label}</span><b>{pct(value)}</b></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${tones[tone]}`} style={{ width: `${clampPercentage(value)}%` }}/></div></div>;
}

export default function ProductComparison({ organizationId: activeOrganizationId }) {
  const { organizations } = useAuth();
  const [organizationId, setOrganizationId] = useState("");
  const [products, setProducts] = useState([]);
  const [selected, setSelected] = useState([]);
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { if (activeOrganizationId) setOrganizationId(String(activeOrganizationId)); }, [activeOrganizationId]);
  useEffect(() => { if (!organizationId && organizations.length) setOrganizationId(String(organizations[0].id)); }, [organizations, organizationId]);
  useEffect(() => {
    if (!organizationId) return;
    let alive = true;
    api.get("/products", { params: { organization_id: organizationId, status: "active", page: 1, page_size: 100 } })
      .then(({ data }) => { if (alive) { setProducts(data.items || []); setSelected([]); setComparison(null); } })
      .catch((err) => { if (alive) setError(err.response?.data?.detail || "Unable to load products."); });
    return () => { alive = false; };
  }, [organizationId]);

  const selectedProducts = useMemo(() => products.filter((product) => selected.includes(product.id)), [products, selected]);
  function toggleProduct(id) { setSelected((current) => current.includes(id) ? current.filter((value) => value !== id) : current.length < 4 ? [...current, id] : current); setComparison(null); }
  async function runComparison() {
    if (selected.length < 2) return;
    setLoading(true); setError("");
    try { setComparison(await compareProducts(selected, Number(organizationId))); }
    catch (err) { setError(err.response?.data?.detail || "Comparison failed."); }
    finally { setLoading(false); }
  }
  const aspectNames = [...new Set((comparison?.products || []).flatMap((product) => product.aspects.map((item) => item.aspect)))].sort();

  return <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-8">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-semibold text-indigo-600">PRODUCT INTELLIGENCE</p><h1 className="mt-1 text-3xl font-bold text-slate-900">Product comparison</h1><p className="mt-2 text-sm text-slate-500">Compare customer sentiment, product aspects, review coverage and recurring issues.</p></div><div className="rounded-xl bg-indigo-50 p-3 text-indigo-700"><ArrowLeftRight size={24}/></div></div>
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="grid gap-4 md:grid-cols-[1fr_2fr]"><label className="text-sm font-medium text-slate-700">Workspace<select className="form-input mt-2" value={organizationId} onChange={(e) => setOrganizationId(e.target.value)}>{organizations.map((org) => <option key={org.id} value={org.id}>{org.name}</option>)}</select></label><div><div className="flex justify-between text-sm"><b>Select products (2–4)</b><span className="text-slate-500">{selected.length}/4 selected</span></div><div className="mt-2 grid gap-2 sm:grid-cols-2">{products.map((product) => <label key={product.id} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 ${selected.includes(product.id) ? "border-indigo-400 bg-indigo-50" : "border-slate-200"}`}><input type="checkbox" checked={selected.includes(product.id)} disabled={!selected.includes(product.id) && selected.length >= 4} onChange={() => toggleProduct(product.id)}/><span className="min-w-0"><span className="block truncate text-sm font-semibold">{product.name}</span><span className="text-xs text-slate-500">{product.brand || product.category || "Product"}</span></span></label>)}</div></div></div><div className="mt-4 flex flex-wrap items-center gap-3"><button onClick={runComparison} disabled={selected.length < 2 || loading} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{loading ? <RefreshCw className="animate-spin" size={16}/> : <BarChart3 size={16}/>} Compare products</button><span className="text-xs text-slate-500">{selectedProducts.map((item) => item.name).join(" · ")}</span></div></section>
    {error && <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"><AlertCircle size={17}/>{error}</div>}
    {comparison && <>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{comparison.products.map((product) => <article key={product.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="truncate text-lg font-bold">{product.name}</p><p className="mt-1 text-xs text-slate-500">{product.brand || product.category || "Product"}</p><div className="mt-4 grid grid-cols-2 gap-3"><div><p className="text-xs text-slate-500">Average rating</p><p className="text-2xl font-bold">{product.average_rating ?? "—"}<span className="text-sm text-slate-400">/5</span></p></div><div><p className="text-xs text-slate-500">Reviews</p><p className="text-2xl font-bold">{product.total_reviews}</p></div></div><div className="mt-4"><p className="mb-2 text-xs text-slate-500">Analysis coverage · {product.analyzed_reviews}/{product.total_reviews}</p><div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-indigo-500" style={{ width: `${calculateCoverage(product.analyzed_reviews, product.total_reviews)}%` }}/></div><p className="mt-1 text-right text-xs font-semibold">{pct(product.analysis_coverage_percentage)}</p></div><div className="mt-4 space-y-3">{["positive", "neutral", "negative"].map((key) => <MetricBar key={key} label={key} tone={key} value={product.sentiment.percentages[key]}/>)}</div></article>)}</div>
      <section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="text-lg font-bold">Aspect sentiment comparison</h2><p className="mt-1 text-xs text-slate-500">Percentages are based only on completed aspect analyses.</p>{aspectNames.length ? <div className="mt-4 space-y-5">{aspectNames.map((aspect) => <div key={aspect}><h3 className="mb-2 text-sm font-semibold capitalize">{aspect.replaceAll("_", " ")}</h3><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">{comparison.products.map((product) => { const metric = product.aspects.find((item) => item.aspect === aspect); return <div key={product.id} className="rounded-lg bg-slate-50 p-3"><p className="truncate text-xs font-semibold text-slate-600">{product.name}</p>{metric ? <><p className="mt-2 text-xs">Positive {pct(metric.positive_percentage)}</p><div className="mt-1 h-2 rounded-full bg-slate-200"><div className="h-2 rounded-full bg-emerald-500" style={{ width: `${metric.positive_percentage}%` }}/></div><p className="mt-2 text-xs">Negative {pct(metric.negative_percentage)} · {metric.total} mentions</p></> : <p className="mt-2 text-xs text-slate-400">No aspect analysis available</p>}</div>; })}</div></div>)}</div> : <p className="mt-4 text-sm text-slate-500">No completed aspect analyses found for these products.</p>}</section>
      <section className="grid gap-4 lg:grid-cols-2">{comparison.products.map((product) => <article key={product.id} className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="text-lg font-bold">{product.name}: recurring issues</h2>{product.top_issues.length ? <ul className="mt-3 space-y-3">{product.top_issues.map((issue) => <li key={issue.name} className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2"><div><p className="text-sm font-semibold">{issue.name}</p><p className="text-xs text-slate-500">{issue.negative_review_count} negative mentions / {issue.review_count} reviews</p></div><span className="rounded-full bg-slate-100 px-2 py-1 text-xs capitalize">{issue.severity}</span></li>)}</ul> : <p className="mt-3 text-sm text-slate-500">No issue data available.</p>}<h3 className="mt-5 text-sm font-semibold">Review summary</h3>{product.insights_stale && <p className="mt-1 text-xs text-amber-700">Insights may be outdated. Refresh them in AI Insights.</p>}{product.summary ? <div className="mt-2 space-y-2 text-sm text-slate-600"><p><b>Overall:</b> {product.summary.overall || "—"}</p><p><b>Positive:</b> {product.summary.positive || "—"}</p><p><b>Negative:</b> {product.summary.negative || "—"}</p></div> : <p className="mt-2 text-sm text-slate-500">Insights have not been generated.</p>}</article>)}</section>
      <div className="rounded-xl bg-amber-50 p-4 text-xs leading-5 text-amber-900"><b>Interpretation notes</b><ul className="mt-1 list-disc pl-5">{comparison.notes.map((note) => <li key={note}>{note}</li>)}</ul></div>
    </>}
  </div>;
}
