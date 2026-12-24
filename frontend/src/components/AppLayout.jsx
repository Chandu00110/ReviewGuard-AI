
import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  MessageSquareText,
  ShieldCheck,
  Plus,
  Building2,
  BrainCircuit,
  Users,
  ArrowLeftRight,
  FileDown,
  CircleUserRound,
  Menu,
  X,
} from "lucide-react";

import api from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function AppLayout({
  organizations,
  selectedOrganization,
  setSelectedOrganization,
  setOrganizations,
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenu, setMobileMenu] = useState(false);
  const [showOrganizationForm, setShowOrganizationForm] =
    useState(false);

  const [organizationName, setOrganizationName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const navigation = [
    {
      name: "Dashboard",
      path: "/",
      icon: LayoutDashboard,
    },
    {
      name: "Products",
      path: "/products",
      icon: Package,
    },
    {
      name: "Reviews",
      path: "/reviews",
      icon: MessageSquareText,
    },
    {
      name: "AI Insights",
      path: "/ai-insights",
      icon: BrainCircuit,
    },
    {
      name: "Compare Products",
      path: "/comparison",
      icon: ArrowLeftRight,
    },
    {
      name: "Reports",
      path: "/reports",
      icon: FileDown,
    },
    {
      name: "Team",
      path: "/team",
      icon: Users,
    },
    {
      name: "Profile",
      path: "/profile",
      icon: CircleUserRound,
    },
  ];

  async function createOrganization(e) {
    e.preventDefault();

    if (organizationName.trim().length < 2) {
      setError("Organization name must contain at least 2 characters.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const response = await api.post("/organizations", {
        name: organizationName.trim(),
      });

      const newOrganization = response.data;

      setOrganizations((previous) => [
        newOrganization,
        ...previous,
      ]);

      setSelectedOrganization(newOrganization);
      setOrganizationName("");
      setShowOrganizationForm(false);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to create organization."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  function handleOrganizationChange(e) {
    const id = Number(e.target.value);

    const organization = organizations.find(
      (item) => item.id === id
    );

    setSelectedOrganization(organization || null);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">

      {/* Mobile overlay */}
      {mobileMenu && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setMobileMenu(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col
        border-r border-slate-200 bg-white transition-transform
        lg:translate-x-0
        ${mobileMenu ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex h-20 items-center justify-between border-b px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <ShieldCheck size={23} />
            </div>

            <div>
              <h1 className="text-lg font-bold tracking-tight">
                ReviewGuard
              </h1>
              <p className="text-xs text-slate-500">
                Product Intelligence
              </p>
            </div>
          </div>

          <button
            className="lg:hidden"
            onClick={() => setMobileMenu(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-4 py-6">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </p>

          <nav className="space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === "/"}
                  onClick={() => setMobileMenu(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition ${
                      isActive
                        ? "bg-indigo-50 text-indigo-700"
                        : "text-slate-600 hover:bg-slate-100"
                    }`
                  }
                >
                  <Icon size={19} />
                  {item.name}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto border-t p-4">
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="flex items-center gap-2">
              <Building2 size={17} className="text-slate-500" />
              <span className="text-xs font-semibold text-slate-600">
                Current workspace
              </span>
            </div>

            <p className="mt-2 truncate text-sm font-semibold">
              {selectedOrganization?.name || "No organization"}
            </p>
          </div>

          <p className="mt-4 text-center text-xs text-slate-400">
            ReviewGuard AI · Development
          </p>
        </div>
      </aside>

      {/* Main content */}
      <div className="min-h-screen lg:pl-64">

        {/* Header */}
        <header className="sticky top-0 z-30 flex min-h-20 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"
              onClick={() => setMobileMenu(true)}
            >
              <Menu size={21} />
            </button>

            <div>
              <h2 className="text-base font-semibold">
                ReviewGuard AI
              </h2>
              <p className="hidden text-xs text-slate-500 sm:block">
                Review Intelligence Platform
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedOrganization?.id || ""}
              onChange={handleOrganizationChange}
              className="max-w-40 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 sm:max-w-52"
            >
              <option value="" disabled>
                Select organization
              </option>

              {organizations.map((organization) => (
                <option
                  key={organization.id}
                  value={organization.id}
                >
                  {organization.name}
                </option>
              ))}
            </select>

            <span className="hidden text-sm text-slate-600 xl:inline">{user?.full_name}</span>
            <button
              onClick={handleLogout}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Sign out
            </button>
            <button
              onClick={() => {
                setError("");
                setShowOrganizationForm(true);
              }}
              className="flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <Plus size={17} />
              <span className="hidden sm:inline">
                Add organization
              </span>
            </button>
          </div>
        </header>

        {/* Organization creation */}
        {showOrganizationForm && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
              <div className="mb-5 flex items-center justify-between">
                <h3 className="text-lg font-bold">
                  Create organization
                </h3>

                <button
                  onClick={() => setShowOrganizationForm(false)}
                  className="rounded-lg p-2 hover:bg-slate-100"
                >
                  <X size={19} />
                </button>
              </div>

              <form onSubmit={createOrganization}>
                <label className="mb-2 block text-sm font-medium">
                  Organization name
                </label>

                <input
                  value={organizationName}
                  onChange={(e) =>
                    setOrganizationName(e.target.value)
                  }
                  placeholder="Enter organization name"
                  className="w-full rounded-lg border border-slate-200 px-3 py-3 outline-none focus:border-indigo-500"
                  required
                  minLength={2}
                />

                {error && (
                  <p className="mt-2 text-sm text-red-600">
                    {error}
                  </p>
                )}

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowOrganizationForm(false)}
                    className="rounded-lg border px-4 py-2 text-sm"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                  >
                    {saving ? "Creating..." : "Create"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        <main className="mx-auto max-w-7xl p-4 sm:p-8">
          <Outlet context={{ selectedOrganization }} />
        </main>
      </div>
    </div>
  );
}
