"use client";

import { useState, useEffect, useCallback } from "react";

interface Workspace {
  id: string;
  name: string;
  slug: string;
  plan: string;
  imagesThisMonth: number;
}

interface SettingsResponse {
  workspace: Workspace;
}

export default function SettingsPage() {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const fetchWorkspace = useCallback(async () => {
    try {
      const res = await fetch("/api/workspace/settings");
      if (res.ok) {
        const data = await res.json() as SettingsResponse;
        setWorkspace(data.workspace);
        setName(data.workspace.name);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void fetchWorkspace();
  }, [fetchWorkspace]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/workspace/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (res.ok) {
        const data = await res.json() as SettingsResponse;
        setWorkspace(data.workspace);
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      }
    } catch {
      // ignore
    } finally {
      setSaving(false);
    }
  };

  const PLAN_LIMITS: Record<string, number> = { free: 100, pro: 10000, business: -1 };
  const limit = workspace ? PLAN_LIMITS[workspace.plan] ?? 100 : 100;

  return (
    <div className="p-6 md:p-8 max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-slate-400 mt-1 text-sm">Manage your workspace configuration</p>
      </div>

      {/* Workspace name */}
      <form onSubmit={(e) => void handleSave(e)} className="bg-slate-900 border border-slate-800 rounded-xl p-6 mb-6">
        <h2 className="text-white font-semibold mb-4">Workspace</h2>
        <div className="mb-4">
          <label className="block text-sm text-slate-300 mb-1">Workspace Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500"
            placeholder="My Workspace"
            required
          />
        </div>
        {workspace && (
          <div className="mb-4">
            <label className="block text-sm text-slate-300 mb-1">Workspace Slug</label>
            <input
              type="text"
              value={workspace.slug}
              disabled
              className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-3 py-2 text-slate-400 text-sm cursor-not-allowed"
            />
          </div>
        )}
        <button
          type="submit"
          disabled={saving || !workspace}
          className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          {saved ? "Saved!" : saving ? "Saving…" : "Save Changes"}
        </button>
      </form>

      {/* Plan info */}
      {workspace && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <h2 className="text-white font-semibold mb-4">Plan</h2>
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 capitalize">
                {workspace.plan}
              </span>
            </div>
            <a
              href="/pricing"
              className="text-sm text-indigo-400 hover:text-indigo-300"
            >
              Upgrade →
            </a>
          </div>
          <div className="text-sm text-slate-400">
            <span className="text-white font-medium">{workspace.imagesThisMonth.toLocaleString()}</span>
            {" / "}
            {limit === -1 ? "unlimited" : limit.toLocaleString()} images this month
          </div>
          {limit !== -1 && (
            <div className="mt-2 h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 rounded-full transition-all"
                style={{ width: `${Math.min((workspace.imagesThisMonth / limit) * 100, 100)}%` }}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
