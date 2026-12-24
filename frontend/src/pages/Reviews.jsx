
import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Star,
  MessageSquareText,
} from "lucide-react";

import api from "../services/api";

const emptyForm = {
  product_id: "",
  title: "",
  content: "",
  rating: "5",
  reviewer_identifier: "",
};

export default function Reviews() {
  const { selectedOrganization } = useOutletContext();

  const [reviews, setReviews] = useState([]);
  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [ratingFilter, setRatingFilter] = useState("");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [showForm, setShowForm] = useState(false);
  const [editingReview, setEditingReview] = useState(null);
  const [form, setForm] = useState(emptyForm);

  async function loadProducts() {
    if (!selectedOrganization) return;

    try {
      const response = await api.get("/products", {
        params: {
          organization_id: selectedOrganization.id,
          page: 1,
          page_size: 100,
          status: "active",
        },
      });

      setProducts(response.data.items);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to load products."
      );
    }
  }

  async function loadReviews() {
    if (!selectedOrganization) return;

    try {
      setLoading(true);
      setError("");

      const response = await api.get("/reviews", {
        params: {
          organization_id: selectedOrganization.id,
          search: search.trim() || undefined,
          rating: ratingFilter || undefined,
          page,
          page_size: 10,
        },
      });

      setReviews(response.data.items);
      setTotal(response.data.total);
      setTotalPages(Math.max(1, response.data.total_pages));
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to load reviews."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setPage(1);
  }, [selectedOrganization, search, ratingFilter]);

  useEffect(() => {
    loadProducts();
  }, [selectedOrganization]);

  useEffect(() => {
    loadReviews();
  }, [selectedOrganization, page, search, ratingFilter]);

  function openCreateForm() {
    setEditingReview(null);

    setForm({
      ...emptyForm,
      product_id: products[0]?.id?.toString() || "",
    });

    setError("");
    setShowForm(true);
  }

  function openEditForm(review) {
    setEditingReview(review);

    setForm({
      product_id: String(review.product_id),
      title: review.title || "",
      content: review.content,
      rating: String(review.rating),
      reviewer_identifier: review.reviewer_identifier || "",
    });

    setError("");
    setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");

      const payload = {
        title: form.title.trim() || null,
        content: form.content.trim(),
        rating: Number(form.rating),
        reviewer_identifier:
          form.reviewer_identifier.trim() || null,
      };

      if (editingReview) {
        await api.patch(
          `/reviews/${editingReview.id}`,
          payload,
          {
            params: {
              organization_id: selectedOrganization.id,
            },
          }
        );
      } else {
        await api.post("/reviews", {
          ...payload,
          product_id: Number(form.product_id),
          source: "user_submitted",
        });
      }

      setShowForm(false);
      setEditingReview(null);
      setForm(emptyForm);

      await loadReviews();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to save review."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteReview(reviewId) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this review?"
    );

    if (!confirmed) return;

    try {
      setError("");

      await api.delete(`/reviews/${reviewId}`, {
        params: {
          organization_id: selectedOrganization.id,
        },
      });

      await loadReviews();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to delete review."
      );
    }
  }

  if (!selectedOrganization) {
    return (
      <div className="rounded-xl border bg-white p-8 text-center">
        Please create or select an organization first.
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold">Reviews</h1>
          <p className="mt-1 text-sm text-slate-500">
            Collect and manage customer feedback.
          </p>
        </div>

        <button
          onClick={openCreateForm}
          disabled={products.length === 0}
          className="flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={18} />
          Add review
        </button>
      </div>

      {/* Filters */}
      <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
        <div className="flex items-center gap-3 rounded-xl border bg-white px-4 py-3">
          <Search size={18} className="text-slate-400" />

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reviews..."
            className="w-full bg-transparent text-sm outline-none"
          />
        </div>

        <select
          value={ratingFilter}
          onChange={(e) => setRatingFilter(e.target.value)}
          className="rounded-xl border bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
        >
          <option value="">All ratings</option>
          <option value="5">5 stars</option>
          <option value="4">4 stars</option>
          <option value="3">3 stars</option>
          <option value="2">2 stars</option>
          <option value="1">1 star</option>
        </select>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Reviews */}
      <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
        <div className="flex items-center justify-between border-b p-5">
          <div>
            <h2 className="font-semibold">Customer feedback</h2>
            <p className="mt-1 text-xs text-slate-500">
              {total} reviews found
            </p>
          </div>

          <MessageSquareText
            size={21}
            className="text-slate-400"
          />
        </div>

        <div className="divide-y">
          {loading ? (
            <p className="p-10 text-center text-sm text-slate-500">
              Loading reviews...
            </p>
          ) : reviews.length === 0 ? (
            <div className="p-10 text-center">
              <MessageSquareText
                size={35}
                className="mx-auto text-slate-300"
              />

              <p className="mt-3 font-semibold">
                No reviews found
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Add a review or change your filters.
              </p>
            </div>
          ) : (
            reviews.map((review) => (
              <div key={review.id} className="p-5">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="font-semibold">
                        {review.title || "Customer review"}
                      </h3>

                      <span className="flex items-center gap-1 text-sm font-semibold text-amber-500">
                        <Star size={15} fill="currentColor" />
                        {review.rating}/5
                      </span>
                    </div>

                    <p className="mt-3 text-sm leading-6 text-slate-600">
                      {review.content}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-400">
                      <span>
                        {review.reviewer_identifier || "Anonymous"}
                      </span>

                      <span>
                        Product #{review.product_id}
                      </span>

                      <span>
                        {review.source.replace("_", " ")}
                      </span>

                      <span>
                        {review.created_at
                          ? new Date(review.created_at).toLocaleDateString()
                          : ""}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {[
                        ["Sentiment", review.analysis_status?.sentiment],
                        ["Risk", review.analysis_status?.suspicious],
                        ["Aspects", review.analysis_status?.aspects],
                      ].map(([label, analysis]) => {
                        const state = analysis?.status || "not_started";
                        const color = state === "completed" ? "bg-emerald-50 text-emerald-700" : state === "failed" ? "bg-rose-50 text-rose-700" : state === "pending" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-500";
                        const detail = label === "Sentiment" && analysis?.sentiment ? ` · ${analysis.sentiment}` : label === "Risk" && analysis?.risk_score != null ? ` · ${analysis.risk_score}/100` : "";
                        return <span key={label} className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${color}`}>{label}: {state.replace("_", " ")}{detail}</span>;
                      })}
                    </div>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <button
                      onClick={() => openEditForm(review)}
                      title="Edit review"
                      className="rounded-lg p-2 text-indigo-600 hover:bg-indigo-50"
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      onClick={() => deleteReview(review.id)}
                      title="Delete review"
                      className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t p-4">
          <p className="text-xs text-slate-500">
            Page {page} of {totalPages}
          </p>

          <div className="flex gap-2">
            <button
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border px-3 py-2 text-xs disabled:opacity-40"
            >
              Previous
            </button>

            <button
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border px-3 py-2 text-xs disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Review form */}
      {showForm && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-auto w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold">
                {editingReview ? "Edit review" : "Submit review"}
              </h2>

              <button
                onClick={() => setShowForm(false)}
                className="rounded-lg p-2 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">

              {!editingReview && (
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Product *
                  </label>

                  <select
                    required
                    value={form.product_id}
                    onChange={(e) =>
                      setForm({ ...form, product_id: e.target.value })
                    }
                    className="form-input"
                  >
                    <option value="">Select product</option>

                    {products.map((product) => (
                      <option
                        key={product.id}
                        value={product.id}
                      >
                        {product.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Review title
                </label>

                <input
                  value={form.title}
                  onChange={(e) =>
                    setForm({ ...form, title: e.target.value })
                  }
                  className="form-input"
                  placeholder="Enter review title"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Review content *
                </label>

                <textarea
                  required
                  minLength={1}
                  maxLength={10000}
                  rows="5"
                  value={form.content}
                  onChange={(e) =>
                    setForm({ ...form, content: e.target.value })
                  }
                  className="form-input"
                  placeholder="Write your review..."
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Rating *
                  </label>

                  <select
                    required
                    value={form.rating}
                    onChange={(e) =>
                      setForm({ ...form, rating: e.target.value })
                    }
                    className="form-input"
                  >
                    <option value="5">5 - Excellent</option>
                    <option value="4">4 - Good</option>
                    <option value="3">3 - Average</option>
                    <option value="2">2 - Poor</option>
                    <option value="1">1 - Very poor</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Reviewer identifier
                  </label>

                  <input
                    value={form.reviewer_identifier}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        reviewer_identifier: e.target.value,
                      })
                    }
                    className="form-input"
                    placeholder="Customer ID or name"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t pt-5">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-lg border px-4 py-2 text-sm"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingReview
                    ? "Update review"
                    : "Submit review"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
