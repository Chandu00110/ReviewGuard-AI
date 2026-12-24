import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, MessageCircle, Package, Star } from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const inputClass = "w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

export default function CustomerProductDetail() {
  const { productId } = useParams();
  const { user } = useAuth();
  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [myReview, setMyReview] = useState(null);
  const [summary, setSummary] = useState(null);
  const [issues, setIssues] = useState([]);
  const [sentimentStats, setSentimentStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reviewForm, setReviewForm] = useState({ title: "", content: "", rating: "5" });
  const [reviewMessage, setReviewMessage] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState(null);
  const [asking, setAsking] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [productRes, reviewRes, myReviewsRes] = await Promise.all([
        api.get(`/products/${productId}`),
        api.get("/reviews", { params: { product_id: productId, page: 1, page_size: 30 } }),
        api.get("/reviews/mine", { params: { product_id: productId, page: 1, page_size: 1 } }),
      ]);
      setProduct(productRes.data); setReviews(reviewRes.data.items || []);
      setMyReview((myReviewsRes.data.items || []).find(item => item.product_id === Number(productId)) || null);
      const [summaryRes, issuesRes, sentimentRes] = await Promise.allSettled([
        api.get(`/analysis/products/${productId}/summary`),
        api.get(`/analysis/products/${productId}/issues`),
        api.get(`/products/${productId}/sentiment-summary`),
      ]);
      setSummary(summaryRes.status === "fulfilled" ? summaryRes.value.data : null);
      setIssues(issuesRes.status === "fulfilled" ? issuesRes.value.data.issues || [] : []);
      setSentimentStats(sentimentRes.status === "fulfilled" ? sentimentRes.value.data : null);
    } catch (err) { setError(err.response?.data?.detail || "Unable to load this product."); }
    finally { setLoading(false); }
  }, [productId]);

  useEffect(() => { load(); }, [load]);

  async function submitReview(event) {
    event.preventDefault(); setSubmitting(true); setReviewMessage("");
    try {
      await api.post("/reviews", { product_id: Number(productId), title: reviewForm.title.trim() || null, content: reviewForm.content.trim(), rating: Number(reviewForm.rating) });
      setReviewMessage("Your review was submitted. AI analysis has been queued and may take a little time.");
      setReviewForm({ title: "", content: "", rating: "5" });
      await load();
    } catch (err) { setReviewMessage(err.response?.data?.detail || "Unable to submit review."); }
    finally { setSubmitting(false); }
  }

  async function askQuestion(event) {
    event.preventDefault(); setAsking(true); setAnswer(null);
    try { const { data } = await api.post(`/products/${productId}/qa`, { question, limit: 5 }); setAnswer(data); }
    catch (err) { setAnswer({ answer: err.response?.data?.detail || "Unable to answer this question.", evidence: [], limitations: [] }); }
    finally { setAsking(false); }
  }

  if (loading) return <p className="py-16 text-center text-slate-500">Loading product insights...</p>;
  if (error || !product) return <div className="rounded-xl bg-white p-8"><p className="text-red-600">{error || "Product not found."}</p><Link to="/customer" className="mt-4 inline-block text-indigo-600">Back to products</Link></div>;

  const averageRating = sentimentStats?.average_rating ?? (reviews.length ? (reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length).toFixed(1) : "—");
  return <div className="space-y-7"><Link to="/customer" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-indigo-600"><ArrowLeft size={16}/> Back to products</Link>
    <section className="grid gap-6 rounded-2xl border bg-white p-6 md:grid-cols-[240px_1fr]"><div className="flex h-52 items-center justify-center overflow-hidden rounded-xl bg-slate-100">{product.image_url ? <img src={product.image_url} alt={product.name} className="h-full w-full object-cover"/> : <Package size={56} className="text-slate-300"/>}</div><div><p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">{product.brand || product.category || "Product"}</p><h1 className="mt-2 text-3xl font-bold">{product.name}</h1><p className="mt-3 text-sm leading-6 text-slate-600">{product.description || "No product description has been provided."}</p><div className="mt-5 flex flex-wrap gap-5 text-sm"><span className="inline-flex items-center gap-2"><Star size={17} className="fill-amber-400 text-amber-400"/>{averageRating} average rating</span><span>{sentimentStats?.total_reviews ?? reviews.length} total reviews</span></div></div></section>
    <section className="rounded-xl border bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-bold">Customer sentiment</h2><p className="text-xs text-slate-500">{sentimentStats?.analysed_reviews || 0} of {sentimentStats?.total_reviews || 0} reviews analysed</p></div><div className="mt-4 grid gap-3 sm:grid-cols-3">{(sentimentStats?.distribution || [{sentiment:"positive",count:0,percentage:0},{sentiment:"neutral",count:0,percentage:0},{sentiment:"negative",count:0,percentage:0}]).map(item => <div key={item.sentiment} className="rounded-lg bg-slate-50 p-4"><p className="text-sm capitalize text-slate-500">{item.sentiment}</p><p className="mt-1 text-2xl font-bold">{item.count}</p><p className="text-xs text-slate-500">{item.percentage}%</p></div>)}</div></section>
    <section className="grid gap-5 md:grid-cols-2"><article className="rounded-xl border bg-white p-5"><h2 className="font-bold">AI review summary</h2>{summary ? <><p className="mt-3 text-sm leading-6 text-slate-700">{summary.summary_text}</p>{summary.positive_summary && <div className="mt-4 rounded-lg bg-emerald-50 p-3"><p className="text-xs font-bold uppercase text-emerald-700">Positive feedback</p><p className="mt-1 text-sm text-emerald-900">{summary.positive_summary}</p></div>}{summary.negative_summary && <div className="mt-3 rounded-lg bg-rose-50 p-3"><p className="text-xs font-bold uppercase text-rose-700">Areas to improve</p><p className="mt-1 text-sm text-rose-900">{summary.negative_summary}</p></div>}<p className="mt-3 text-xs text-slate-500">Based on {summary.review_count} reviews · Generated {new Date(summary.generated_at).toLocaleString()}</p></> : <p className="mt-3 text-sm text-slate-500">A product summary has not been generated yet.</p>}</article><article className="rounded-xl border bg-white p-5"><h2 className="font-bold">Frequently reported issues</h2>{issues.length ? <ul className="mt-3 space-y-3">{issues.slice(0, 6).map(issue => <li key={`${issue.issue_key}-${issue.id}`} className="flex items-start justify-between gap-3 border-b pb-2 last:border-0"><div><p className="text-sm font-semibold">{issue.issue_name}</p><p className="text-xs text-slate-500">{issue.negative_review_count} negative mentions</p></div><span className="rounded-full bg-slate-100 px-2 py-1 text-xs capitalize">{issue.severity}</span></li>)}</ul> : <p className="mt-3 text-sm text-slate-500">No product issues have been generated yet.</p>}</article></section>
    <section className="rounded-xl border bg-white p-5"><div className="flex items-center gap-2"><MessageCircle className="text-indigo-600"/><h2 className="font-bold">Ask about this product</h2></div><p className="mt-1 text-sm text-slate-500">Answers are grounded in stored product reviews and show the supporting evidence.</p><form onSubmit={askQuestion} className="mt-4 flex flex-col gap-3 sm:flex-row"><input className={inputClass} minLength={5} maxLength={500} required value={question} onChange={e => setQuestion(e.target.value)} placeholder="Example: What do customers say about the battery?"/><button disabled={asking} className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{asking ? "Searching..." : "Ask question"}</button></form>{answer && <div className="mt-4 rounded-lg bg-slate-50 p-4"><p className="text-sm leading-6 text-slate-800">{answer.answer}</p><p className="mt-2 text-xs text-slate-500">Answer method: {answer.answer_method === "extractive_question_answering" ? "Extractive AI question answering" : "Review evidence retrieval"}{answer.model_version ? ` · ${answer.model_version}` : ""}</p>{answer.evidence?.length > 0 && <div className="mt-4 space-y-2"><p className="text-xs font-bold uppercase text-slate-500">Evidence</p>{answer.evidence.map(item => <blockquote key={item.review_id} className="rounded-md border-l-2 border-indigo-400 bg-white p-3 text-sm"><p>{item.excerpt}</p><p className="mt-1 text-xs text-slate-500">Review #{item.review_id} · {item.rating}/5</p></blockquote>)}</div>}{answer.limitations?.map((item, index) => <p key={index} className="mt-2 text-xs text-amber-700">{item}</p>)}</div>}</section>
    <section className="grid gap-5 lg:grid-cols-[1fr_360px]"><article className="rounded-xl border bg-white p-5"><h2 className="text-lg font-bold">Customer reviews</h2>{reviews.length ? <div className="mt-4 space-y-4">{reviews.map(review => <div key={review.id} className="border-b pb-4 last:border-0"><div className="flex items-center justify-between gap-3"><p className="font-semibold">{review.title || "Customer review"}</p><span className="text-sm text-amber-600">{"★".repeat(review.rating)}{"☆".repeat(5-review.rating)}</span></div><p className="mt-2 text-sm leading-6 text-slate-700">{review.content}</p><p className="mt-2 text-xs text-slate-400">{review.created_at ? new Date(review.created_at).toLocaleDateString() : ""}</p></div>)}</div> : <p className="mt-3 text-sm text-slate-500">No reviews yet. Be the first to share your experience.</p>}</article>
      <aside className="h-fit rounded-xl border bg-white p-5"><h2 className="font-bold">Write a review</h2>{user?.role === "customer" && myReview ? <div className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">You have already submitted a review for this product. <Link to="/customer/my-reviews" className="font-semibold underline">Manage your review</Link>.</div> : user?.role === "customer" ? <form onSubmit={submitReview} className="mt-4 space-y-3"><label className="block text-sm">Title<input className={`${inputClass} mt-1`} maxLength={255} value={reviewForm.title} onChange={e => setReviewForm({...reviewForm, title: e.target.value})} placeholder="Summarize your experience"/></label><label className="block text-sm">Rating<select className={`${inputClass} mt-1`} value={reviewForm.rating} onChange={e => setReviewForm({...reviewForm, rating: e.target.value})}>{[5,4,3,2,1].map(value => <option key={value} value={value}>{value} star{value>1?"s":""}</option>)}</select></label><label className="block text-sm">Your review<textarea className={`${inputClass} mt-1 min-h-28`} required minLength={1} maxLength={10000} value={reviewForm.content} onChange={e => setReviewForm({...reviewForm, content: e.target.value})} placeholder="Share your experience..."/></label><button disabled={submitting} className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{submitting ? "Submitting..." : "Submit review"}</button>{reviewMessage && <p role="status" className="text-sm text-slate-600">{reviewMessage}</p>}</form> : <p className="mt-3 text-sm text-slate-600">Sign in with a customer account to submit a review.</p>}</aside></section>
  </div>;
}
