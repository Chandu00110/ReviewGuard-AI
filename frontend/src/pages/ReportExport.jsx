import { useEffect, useState } from "react";
import { Download, FileJson, FileSpreadsheet, FileText } from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function ReportExport({ organizationId: activeOrganizationId }) {
  const { organizations } = useAuth();
  const [organizationId, setOrganizationId] = useState("");
  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState("");
  const [format, setFormat] = useState("csv");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  useEffect(() => { if (activeOrganizationId) setOrganizationId(String(activeOrganizationId)); }, [activeOrganizationId]);
  useEffect(() => { if (!organizationId && organizations.length) setOrganizationId(String(organizations[0].id)); }, [organizations, organizationId]);
  useEffect(() => { if (!organizationId) return; api.get("/products", { params: { organization_id: organizationId, status: "active", page: 1, page_size: 100 } }).then(({ data }) => { setProducts(data.items || []); setProductId(""); }).catch((e) => setError(e.response?.data?.detail || "Could not load products.")); }, [organizationId]);
  async function downloadReport() {
    if (!productId) return;
    setBusy(true); setError(""); setSuccess("");
    try {
      const response = await api.get(`/reports/products/${productId}`, { params: { organization_id: organizationId, format }, responseType: "blob" });
      const extension = format === "json" ? "json" : format === "pdf" ? "pdf" : "csv";
      const blob = new Blob([response.data], { type: response.headers["content-type"] || "application/octet-stream" });
      const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = `reviewguard-product-${productId}-report.${extension}`; document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
      setSuccess("Report generated and downloaded.");
    } catch (e) { setError(e.response?.data?.detail || "Report export failed. Please try again."); }
    finally { setBusy(false); }
  }
  return <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-8"><div><p className="text-sm font-semibold text-indigo-600">REPORTING</p><h1 className="mt-1 text-3xl font-bold">Export product report</h1><p className="mt-2 text-sm text-slate-500">Download review records with available sentiment, risk and aspect analysis.</p></div><section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><label className="block text-sm font-medium">Workspace<select className="form-input mt-2" value={organizationId} onChange={(e) => setOrganizationId(e.target.value)}>{organizations.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></label><label className="block text-sm font-medium">Product<select className="form-input mt-2" value={productId} onChange={(e) => setProductId(e.target.value)}><option value="">Select a product</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label><div><p className="mb-2 text-sm font-medium">Export format</p><div className="grid gap-3 sm:grid-cols-3">{[{id:"csv",name:"CSV",desc:"Review-level data",icon:FileSpreadsheet},{id:"json",name:"JSON",desc:"Structured report",icon:FileJson},{id:"pdf",name:"PDF",desc:"Readable report",icon:FileText}].map((item) => { const Icon=item.icon; return <button key={item.id} onClick={() => setFormat(item.id)} className={`rounded-xl border p-4 text-left ${format===item.id ? "border-indigo-500 bg-indigo-50" : "border-slate-200"}`}><Icon className="mb-2 text-indigo-600" size={22}/><b className="block text-sm">{item.name}</b><span className="text-xs text-slate-500">{item.desc}</span></button>; })}</div></div>{error && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}{success && <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{success}</p>}<button disabled={!productId || busy} onClick={downloadReport} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"><Download size={17}/>{busy ? "Preparing report..." : "Download report"}</button><p className="text-xs leading-5 text-slate-500">CSV/JSON include up to 5,000 most recent reviews. PDF displays up to 100 reviews. Missing analysis remains blank rather than being guessed.</p></section></div>;
}
