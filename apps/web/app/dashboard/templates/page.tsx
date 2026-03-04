"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface Template {
  id: string;
  name: string;
  variables: string[];
  width: number;
  height: number;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

export default function TemplatesPage() {
  const router = useRouter();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchTemplates = useCallback(async () => {
    try {
      const res = await fetch("/api/templates");
      if (res.ok) {
        const data = await res.json() as { templates: Template[] };
        setTemplates(data.templates ?? []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchTemplates();
  }, [fetchTemplates]);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete template "${name}"? This cannot be undone.`)) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/templates/${id}`, { method: "DELETE" });
      if (res.ok) {
        setTemplates((prev) => prev.filter((t) => t.id !== id));
      }
    } catch {
      // ignore
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Templates</h1>
          <p className="text-slate-400 mt-1 text-sm">
            Manage your HTML templates for OG image generation
          </p>
        </div>
        <Link
          href="/dashboard/templates/new"
          className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          + New Template
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-slate-900 border border-slate-800 rounded-xl p-6 animate-pulse">
              <div className="h-4 bg-slate-800 rounded w-3/4 mb-3" />
              <div className="h-3 bg-slate-800 rounded w-1/2 mb-6" />
              <div className="flex gap-2">
                <div className="h-8 bg-slate-800 rounded flex-1" />
                <div className="h-8 bg-slate-800 rounded w-16" />
              </div>
            </div>
          ))}
        </div>
      ) : templates.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-3xl mb-4">
            ◧
          </div>
          <h3 className="text-white font-semibold text-lg mb-2">No templates yet</h3>
          <p className="text-slate-400 text-sm mb-6 max-w-sm">
            Create an HTML template with <code className="text-indigo-400">{"{{variables}}"}</code> to
            start generating OG images via the API.
          </p>
          <Link
            href="/dashboard/templates/new"
            className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors"
          >
            Create your first template
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {templates.map((tmpl) => (
            <div
              key={tmpl.id}
              className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col"
            >
              {/* Thumbnail placeholder */}
              <div className="w-full aspect-[1200/630] bg-gradient-to-br from-indigo-900/40 via-slate-800 to-slate-900 rounded-lg mb-4 flex items-center justify-center border border-slate-800">
                <span className="text-slate-500 text-xs font-mono">{tmpl.width}×{tmpl.height}</span>
              </div>

              <h3 className="text-white font-semibold truncate mb-1">{tmpl.name}</h3>
              <p className="text-slate-400 text-xs mb-3">
                {tmpl.variables.length} variable{tmpl.variables.length !== 1 ? "s" : ""}
                {tmpl.variables.length > 0 && (
                  <span className="ml-1 text-slate-500">
                    — {tmpl.variables.slice(0, 3).map((v) => `{{${v}}}`).join(", ")}
                    {tmpl.variables.length > 3 && ` +${tmpl.variables.length - 3}`}
                  </span>
                )}
              </p>

              <div className="mt-auto flex items-center gap-2">
                <button
                  onClick={() => router.push(`/dashboard/templates/${tmpl.id}/edit`)}
                  className="flex-1 text-center text-sm font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 px-3 py-2 rounded-lg transition-colors"
                >
                  Edit
                </button>
                <button
                  onClick={() => void handleDelete(tmpl.id, tmpl.name)}
                  disabled={deletingId === tmpl.id}
                  className="text-sm text-red-400 hover:text-red-300 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 px-3 py-2 rounded-lg transition-colors"
                >
                  {deletingId === tmpl.id ? "…" : "Delete"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
