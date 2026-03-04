"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";

interface Template {
  id: string;
  name: string;
  htmlSource: string;
  variables: string[];
  width: number;
  height: number;
  isPublic: boolean;
}

interface TemplateResponse {
  template: Template;
  error?: string;
}

function extractVariables(html: string): string[] {
  const matches = [...html.matchAll(/\{\{(\w+)\}\}/g)];
  return [...new Set(matches.map((m) => m[1]))];
}

export default function EditTemplatePage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [name, setName] = useState("");
  const [html, setHtml] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchTemplate = useCallback(async () => {
    try {
      const res = await fetch(`/api/templates/${id}`);
      if (res.ok) {
        const data = await res.json() as TemplateResponse;
        setName(data.template.name);
        setHtml(data.template.htmlSource);
      } else {
        setError("Template not found");
      }
    } catch {
      setError("Failed to load template");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void fetchTemplate();
  }, [fetchTemplate]);

  const detectedVars = extractVariables(html);

  const handleSave = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      setSaving(true);
      try {
        const res = await fetch(`/api/templates/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, htmlSource: html }),
        });
        const data = await res.json() as TemplateResponse;
        if (res.ok) {
          setSaved(true);
          setTimeout(() => setSaved(false), 2000);
        } else {
          setError(data.error ?? "Failed to save template");
        }
      } catch {
        setError("Network error. Please try again.");
      } finally {
        setSaving(false);
      }
    },
    [id, name, html]
  );

  const handleDelete = useCallback(async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/templates/${id}`, { method: "DELETE" });
      if (res.ok) {
        router.push("/dashboard/templates");
      } else {
        setError("Failed to delete template");
        setShowDeleteModal(false);
      }
    } catch {
      setError("Network error. Please try again.");
      setShowDeleteModal(false);
    } finally {
      setDeleting(false);
    }
  }, [id, router]);

  if (loading) {
    return (
      <div className="p-6 md:p-8 max-w-4xl mx-auto animate-pulse">
        <div className="h-8 bg-slate-800 rounded w-48 mb-8" />
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 mb-6">
          <div className="h-4 bg-slate-800 rounded w-32 mb-3" />
          <div className="h-10 bg-slate-800 rounded" />
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <div className="h-64 bg-slate-800 rounded" />
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Delete confirmation modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 w-full max-w-md mx-4">
            <h2 className="text-white font-semibold text-lg mb-2">Delete Template?</h2>
            <p className="text-slate-400 text-sm mb-6">
              This will permanently delete &quot;{name}&quot; and cannot be undone. Any images
              generated with this template will remain in your history.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 text-sm text-slate-300 bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => void handleDelete()}
                disabled={deleting}
                className="flex-1 text-sm text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 px-4 py-2 rounded-lg transition-colors"
              >
                {deleting ? "Deleting…" : "Delete Template"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="p-6 md:p-8 max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.back()}
              className="text-slate-400 hover:text-white transition-colors"
            >
              ← Back
            </button>
            <div>
              <h1 className="text-2xl font-bold text-white">Edit Template</h1>
              <p className="text-slate-400 text-sm mt-0.5">{name}</p>
            </div>
          </div>
          <button
            onClick={() => setShowDeleteModal(true)}
            className="text-sm text-red-400 hover:text-red-300 bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-lg transition-colors"
          >
            Delete
          </button>
        </div>

        <form onSubmit={(e) => void handleSave(e)} className="space-y-6">
          {/* Name */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <label className="block text-sm font-medium text-slate-300 mb-2">Template Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* HTML editor */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium text-slate-300">HTML Template</label>
              <span className="text-xs text-slate-500">
                Target: <span className="text-slate-400">1200 × 630px</span>
              </span>
            </div>
            <textarea
              value={html}
              onChange={(e) => setHtml(e.target.value)}
              required
              rows={18}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 text-sm text-slate-200 font-mono focus:outline-none focus:border-indigo-500 resize-y"
              spellCheck={false}
            />
            <p className="text-xs text-slate-500 mt-2">
              Use <code className="text-indigo-400">{"{{variableName}}"}</code> for dynamic values.
            </p>
          </div>

          {/* Detected variables */}
          {detectedVars.length > 0 && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <p className="text-sm font-medium text-slate-300 mb-3">
                Detected Variables ({detectedVars.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {detectedVars.map((v) => (
                  <span
                    key={v}
                    className="inline-flex items-center px-3 py-1 rounded-full text-xs font-mono bg-indigo-600/20 text-indigo-300 border border-indigo-500/30"
                  >
                    {"{{"}{v}{"}}"}
                  </span>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-sm text-red-400">
              {error}
            </div>
          )}

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors"
            >
              {saved ? "Saved!" : saving ? "Saving…" : "Save Changes"}
            </button>
            <button
              type="button"
              onClick={() => router.back()}
              className="text-slate-400 hover:text-white text-sm px-5 py-2.5 rounded-lg transition-colors bg-slate-800 hover:bg-slate-700"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
