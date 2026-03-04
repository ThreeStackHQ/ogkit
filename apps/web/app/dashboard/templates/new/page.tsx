"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";

function extractVariables(html: string): string[] {
  const matches = [...html.matchAll(/\{\{(\w+)\}\}/g)];
  return [...new Set(matches.map((m) => m[1]))];
}

interface CreateTemplateResponse {
  template: { id: string };
  error?: string;
}

export default function NewTemplatePage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [html, setHtml] = useState(
    `<div style="width:1200px;height:630px;background:#0f172a;display:flex;align-items:center;justify-content:center;font-family:sans-serif;padding:60px;">
  <div>
    <h1 style="color:white;font-size:64px;font-weight:700;margin:0 0 16px;">{{title}}</h1>
    <p style="color:#94a3b8;font-size:28px;margin:0;">{{description}}</p>
  </div>
</div>`
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const detectedVars = extractVariables(html);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      setSaving(true);
      try {
        const res = await fetch("/api/templates", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, htmlSource: html }),
        });
        const data = await res.json() as CreateTemplateResponse;
        if (res.ok) {
          router.push("/dashboard/templates");
        } else {
          setError(data.error ?? "Failed to create template");
        }
      } catch {
        setError("Network error. Please try again.");
      } finally {
        setSaving(false);
      }
    },
    [name, html, router]
  );

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <button
          onClick={() => router.back()}
          className="text-slate-400 hover:text-white transition-colors"
        >
          ← Back
        </button>
        <div>
          <h1 className="text-2xl font-bold text-white">New Template</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            Write HTML with <code className="text-indigo-400">{"{{variables}}"}</code> to inject
            dynamic content at generation time
          </p>
        </div>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
        {/* Name */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <label className="block text-sm font-medium text-slate-300 mb-2">Template Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500"
            placeholder="e.g. Blog Post Card, Product OG"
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
            rows={16}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 text-sm text-slate-200 font-mono focus:outline-none focus:border-indigo-500 resize-y"
            placeholder='<div style="...">{{title}}</div>'
            spellCheck={false}
          />
          <p className="text-xs text-slate-500 mt-2">
            Use <code className="text-indigo-400">{"{{variableName}}"}</code> syntax for dynamic
            values. Dimensions should be exactly 1200×630px.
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
            <p className="text-xs text-slate-500 mt-3">
              These will be required in the API request body under{" "}
              <code className="text-slate-400">&quot;variables&quot;</code>.
            </p>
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
            {saving ? "Creating…" : "Create Template"}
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
  );
}
