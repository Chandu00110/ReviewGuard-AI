
import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Package,
} from "lucide-react";

import api from "../services/api";

const emptyForm = {
  name: "",
  description: "",
  category: "",
  brand: "",
  sku: "",
  image_url: "",
  status: "active",
};

export default function Products() {
  const { selectedOrganization } = useOutletContext();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  async function loadProducts() {
    if (!selectedOrganization) return;

    try {
      setLoading(true);
      setError("");

      const response = await api.get("/products", {
        params: {
          organization_id: selectedOrganization.id,
          search: search.trim() || undefined,
          page,
          page_size: 10,
        },
      });

      setProducts(response.data.items);
      setTotal(response.data.total);
      setTotalPages(Math.max(1, response.data.total_pages));
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to load products."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setPage(1);
  }, [selectedOrganization, search]);

  useEffect(() => {
    loadProducts();
  }, [selectedOrganization, page, search]);

  function openCreateForm() {
    setEditingProduct(null);
    setForm(emptyForm);
    setError("");
    setShowForm(true);
  }

  function openEditForm(product) {
    setEditingProduct(product);

    setForm({
      name: product.name || "",
      description: product.description || "",
      category: product.category || "",
      brand: product.brand || "",
      sku: product.sku || "",
      image_url: product.image_url || "",
      status: product.status || "active",
    });

    setError("");
    setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (!selectedOrganization) return;

    try {
      setSaving(true);
      setError("");

      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        category: form.category.trim() || null,
        brand: form.brand.trim() || null,
        sku: form.sku.trim() || null,
        image_url: form.image_url.trim() || null,
      };

      if (editingProduct) {
        payload.status = form.status;

        await api.patch(
          `/products/${editingProduct.id}`,
          payload,
          {
            params: {
              organization_id: selectedOrganization.id,
            },
          }
        );
      } else {
        await api.post("/products", {
          ...payload,
          organization_id: selectedOrganization.id,
        });
      }

      setShowForm(false);
      setEditingProduct(null);
      setForm(emptyForm);

      await loadProducts();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to save product."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deactivateProduct(productId) {
    const confirmed = window.confirm(
      "Are you sure you want to deactivate this product?"
    );

    if (!confirmed) return;

    try {
      setError("");

      await api.delete(`/products/${productId}`, {
        params: {
          organization_id: selectedOrganization.id,
        },
      });

      await loadProducts();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to deactivate product."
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

      {/* Page header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold">Products</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your organization's products.
          </p>
        </div>

        <button
          onClick={openCreateForm}
          className="flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          <Plus size={18} />
          Add product
        </button>
      </div>

      {/* Search */}
      <div className="flex items-center gap-3 rounded-xl border bg-white px-4 py-3">
        <Search size={19} className="text-slate-400" />

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by product name, brand or category..."
          className="w-full bg-transparent text-sm outline-none"
        />
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Products table */}
      <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
        <div className="flex items-center justify-between border-b p-5">
          <div>
            <h2 className="font-semibold">All products</h2>
            <p className="mt-1 text-xs text-slate-500">
              {total} products found
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-4">Product</th>
                <th className="px-5 py-4">Brand</th>
                <th className="px-5 py-4">Category</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y">
              {loading ? (
                <tr>
                  <td colSpan="5" className="p-10 text-center text-slate-500">
                    Loading products...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan="5" className="p-10 text-center">
                    <Package className="mx-auto mb-3 text-slate-300" size={32} />
                    <p className="font-medium">No products found</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Add a product to get started.
                    </p>
                  </td>
                </tr>
              ) : (
                products.map((product) => (
                  <tr
                    key={product.id}
                    className="hover:bg-slate-50"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold">
                        {product.name}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        SKU: {product.sku || "Not provided"}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {product.brand || "-"}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {product.category || "-"}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          product.status === "active"
                            ? "bg-green-50 text-green-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {product.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEditForm(product)}
                          title="Edit product"
                          className="rounded-lg p-2 text-indigo-600 hover:bg-indigo-50"
                        >
                          <Pencil size={17} />
                        </button>

                        {product.status === "active" && (
                          <button
                            onClick={() => deactivateProduct(product.id)}
                            title="Deactivate product"
                            className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 size={17} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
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

      {/* Product form */}
      {showForm && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-xl font-bold">
                {editingProduct ? "Edit product" : "Add product"}
              </h2>

              <button
                onClick={() => setShowForm(false)}
                className="rounded-lg p-2 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Product name *
                  </label>

                  <input
                    required
                    minLength={2}
                    maxLength={200}
                    value={form.name}
                    onChange={(e) =>
                      setForm({ ...form, name: e.target.value })
                    }
                    className="form-input"
                    placeholder="Enter product name"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Brand
                  </label>

                  <input
                    value={form.brand}
                    onChange={(e) =>
                      setForm({ ...form, brand: e.target.value })
                    }
                    className="form-input"
                    placeholder="Enter brand"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Category
                  </label>

                  <input
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                    className="form-input"
                    placeholder="e.g. Smartphones"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    SKU
                  </label>

                  <input
                    value={form.sku}
                    onChange={(e) =>
                      setForm({ ...form, sku: e.target.value })
                    }
                    className="form-input"
                    placeholder="Product SKU"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-medium">
                    Image URL
                  </label>

                  <input
                    type="url"
                    value={form.image_url}
                    onChange={(e) =>
                      setForm({ ...form, image_url: e.target.value })
                    }
                    className="form-input"
                    placeholder="https://example.com/image.jpg"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-medium">
                    Description
                  </label>

                  <textarea
                    rows="3"
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
                    className="form-input"
                    placeholder="Describe the product..."
                  />
                </div>

                {editingProduct && (
                  <div>
                    <label className="mb-2 block text-sm font-medium">
                      Status
                    </label>

                    <select
                      value={form.status}
                      onChange={(e) =>
                        setForm({ ...form, status: e.target.value })
                      }
                      className="form-input"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                )}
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
                  disabled={saving}
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingProduct
                    ? "Update product"
                    : "Create product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
