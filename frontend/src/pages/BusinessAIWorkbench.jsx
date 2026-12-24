import { useCallback, useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { BrainCircuit, RefreshCw, Sparkles, AlertTriangle } from "lucide-react";
import api from "../services/api";

export default function BusinessAIWorkbench() {
  const { selectedOrganization } = useOutletContext();
  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [freshness, setFreshness] = useState(null);
  const [summary, setSummary] = useState(null);
  const [issues, setIssues] = useState([]);
  const [aspects, setAspects] = useState([]);
  const [suspicious, setSuspicious] = useState([]);
  const [suspiciousReviews, setSuspiciousReviews] = useState({});

  const loadSuspicious = useCallback(async () => {
    if (!selectedOrganization) return;
    try {
      const { data } = await api.get("/analysis/suspicious", { params: { organization_id: selectedOrganization.id, suspicious_only: true, page: 1, page_size: 10 } });
      setSuspicious(data.items || []);
      const entries = await Promise.all((data.items || []).map(async item => {
        try { const response = await api.get(`/reviews/${item.review_id}`); return [item.review_id, response.data]; }
        catch { return [item.review_id, null]; }
      }));
      setSuspiciousReviews(Object.fromEntries(entries));
    } catch (err) { setError(err.response?.data?.detail || "Unable to load suspicious review results."); }
  }, [selectedOrganization]);

  useEffect(() => {
    let active = true;
    async function loadProducts() {
      if (!selectedOrganization) return;
      try {
        const { data } = await api.get("/products", { params: { organization_id: selectedOrganization.id, page: 1, page_size: 100, status: "active" } });
        if (active) { setProducts(data.items || []); setProductId(current => current || String(data.items?.[0]?.id || "")); }
      } catch (err) { if (active) setError(err.response?.data?.detail || "Unable to load products."); }
    }
    loadProducts(); return () => { active = false; };
  }, [selectedOrganization]);

  const loadProductInsights = useCallback(async () => {
    if (!selectedOrganization || !productId) { setFreshness(null); setSummary(null); setIssues([]); setAspects([]); return; }
    const params = { organization_id: selectedOrganization.id };
    const [fresh, summaryResult, issueResult, aspectResult] = await Promise.allSettled([
      api.get(`/analysis/products/${productId}/freshness`, { params }),
      api.get(`/analysis/products/${productId}/summary`, { params: { window_days: 90 } }),
      api.get(`/analysis/products/${productId}/issues`, { params: { window_days: 90 } }),
      api.get(`/analysis/aspects/products/${productId}`, { params }),
    ]);
    setFreshness(fresh.status === "fulfilled" ? fresh.value.data : null);
    setSummary(summaryResult.status === "fulfilled" ? summaryResult.value.data : null);
    setIssues(issueResult.status === "fulfilled" ? issueResult.value.data.issues || [] : []);
    setAspects(aspectResult.status === "fulfilled" ? aspectResult.value.data.items || [] : []);
  }, [selectedOrganization, productId]);

  useEffect(() => { loadProductInsights(); }, [loadProductInsights]);
  useEffect(() => { loadSuspicious(); }, [loadSuspicious]);

  async function run(label, request) {
    if (!selectedOrganization) return;
    setLoading(true); setError(""); setMessage("");
    try {
      const result = await request();
      setMessage(`${label} completed. ${JSON.stringify(result.data || result).slice(0, 500)}`);
      await loadSuspicious();
      await loadProductInsights();
    } catch (err) { setError(err.response?.data?.detail || `${label} failed.`); }
    finally { setLoading(false); }
  }

  if (!selectedOrganization) return <p className="rounded-xl border bg-white p-8">Select an organization first.</p>;
  return <div className="space-y-6">
    <div><p className="text-sm font-semibold text-indigo-600">AI operations</p><h1 className="mt-1 text-2xl font-bold">AI insights workbench</h1><p className="mt-1 text-sm text-slate-500">Run analysis for existing reviews, inspect risk findings and refresh product intelligence.</p></div>
    <section className="rounded-xl border bg-white p-5"><h2 className="font-bold">Organization-wide analysis</h2><p className="mt-1 text-sm text-slate-500">Processes up to 100 existing reviews per request. New manual and CSV reviews are also queued automatically.</p><div className="mt-4 grid gap-3 sm:grid-cols-3">
      <button disabled={loading} onClick={() => run("Sentiment analysis", () => api.post("/analysis/sentiment/batch", { organization_id: selectedOrganization.id, limit: 100, force: false }))} className="rounded-lg border p-4 text-left hover:border-indigo-400 disabled:opacity-50"><BrainCircuit className="mb-2 text-indigo-600"/><p className="font-semibold">Run sentiment</p><p className="mt-1 text-xs text-slate-500">Classify positive, negative and neutral feedback.</p></button>
      <button disabled={loading} onClick={() => run("Suspicious review detection", () => api.post("/analysis/suspicious/batch", { organization_id: selectedOrganization.id, limit: 100, force: false }))} className="rounded-lg border p-4 text-left hover:border-indigo-400 disabled:opacity-50"><AlertTriangle className="mb-2 text-amber-600"/><p className="font-semibold">Detect suspicious reviews</p><p className="mt-1 text-xs text-slate-500">Calculate risk scores and detection reasons.</p></button>
      <button disabled={loading} onClick={() => run("Aspect analysis", () => api.post("/analysis/aspects/batch", null, { params: { organization_id: selectedOrganization.id, limit: 100, force: false } }))} className="rounded-lg border p-4 text-left hover:border-indigo-400 disabled:opacity-50"><Sparkles className="mb-2 text-indigo-600"/><p className="font-semibold">Analyse product aspects</p><p className="mt-1 text-xs text-slate-500">Extract feature-level sentiment from review sentences.</p></button>
    </div></section>

    <section className="rounded-xl border bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold">Suspicious review findings</h2><p className="mt-1 text-sm text-slate-500">High-risk reviews from the latest completed detection run.</p></div><button onClick={loadSuspicious} className="rounded-lg border px-3 py-2 text-sm">Refresh list</button></div>
      {suspicious.length ? <div className="mt-4 space-y-3">{suspicious.map(item => { const review = suspiciousReviews[item.review_id]; return <article key={item.review_id} className="rounded-lg border p-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{review?.title || `Review #${item.review_id}`}</p><span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">Risk {item.risk_score}/100 · {item.risk_level}</span></div><p className="mt-2 text-sm text-slate-700">{review?.content || "Review details unavailable."}</p><div className="mt-2 flex flex-wrap gap-2">{(item.detection_reasons || []).map(reason => <span key={reason.code} className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-600">{reason.description}</span>)}</div></article>; })}</div> : <p className="mt-4 text-sm text-slate-500">No completed high-risk findings are available. Run suspicious detection to analyse existing reviews.</p>}
    </section>

    <section className="rounded-xl border bg-white p-5"><h2 className="font-bold">Product intelligence</h2><p className="mt-1 text-sm text-slate-500">Review freshness, sentiment aspects, generated summaries and detected issues.</p><div className="mt-4 flex flex-col gap-3 sm:flex-row"><select value={productId} onChange={e => setProductId(e.target.value)} className="min-w-0 flex-1 rounded-lg border px-3 py-2.5 text-sm"><option value="">Select product</option>{products.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select><button disabled={loading || !productId} onClick={() => run("Product insight refresh", () => api.post(`/analysis/products/${productId}/generate`, { organization_id: selectedOrganization.id, window_days: 90 }))} className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{loading ? "Processing..." : "Refresh insights"}</button></div>
      {freshness && <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm"><p>Summary: <strong>{freshness.summary_stale ? "Needs refresh" : "Current"}</strong></p><p>Product issues: <strong>{freshness.issues_stale ? "Needs refresh" : "Current"}</strong></p><p className="mt-1 text-xs text-slate-500">Latest review: {freshness.latest_review_at ? new Date(freshness.latest_review_at).toLocaleString() : "No reviews"}</p></div>}
      {summary && (
        <div className="mt-4 rounded-lg border p-4">
          <h3 className="font-semibold">Overall summary</h3>
          <p className="mt-2 text-sm leading-6 text-slate-700">{summary.summary_text}</p>
          {summary.positive_summary && (
            <p className="mt-3 text-sm"><strong className="text-emerald-700">Positive: </strong>{summary.positive_summary}</p>
          )}
          {summary.negative_summary && (
            <p className="mt-2 text-sm"><strong className="text-rose-700">Negative: </strong>{summary.negative_summary}</p>
          )}
        </div>
      )}
      {aspects.length > 0 && (
        <div className="mt-4">
          <h3 className="font-semibold">Aspect sentiment</h3>
          <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {aspects.map(item => (
              <div key={item.aspect} className="rounded-lg bg-slate-50 p-3">
                <p className="font-medium capitalize">{item.aspect.replaceAll("_", " ")}</p>
                <p className="mt-1 text-sm text-slate-600">{item.positive} positive · {item.neutral} neutral · {item.negative} negative</p>
                <p className="text-xs text-slate-500">{item.mentions} mentions</p>
              </div>
            ))}
          </div>
        </div>
      )}
      {issues.length > 0 && (
        <div className="mt-4">
          <h3 className="font-semibold">Detected product issues</h3>
          <ul className="mt-2 space-y-2">
            {issues.map(issue => (
              <li key={issue.issue_key} className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 p-3">
                <span className="text-sm font-medium">{issue.issue_name}</span>
                <span className="text-xs text-slate-500">{issue.negative_review_count} negative · {issue.severity}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}{message && <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-emerald-50 p-3 text-xs text-emerald-800">{message}</pre>}
  </div>;
}
