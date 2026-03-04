"use client";

import { useState, useEffect, useCallback } from "react";

interface ApiKey {
  id: string;
  name: string;
  keyPrefix: string;
  lastUsedAt: string | null;
  createdAt: string;
}

interface ApiKeysResponse {
  keys: ApiKey[];
}

interface CreateApiKeyResponse {
  key: string;
  apiKey: ApiKey;
}

export default function ApiKeysPage() {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [newKeyName, setNewKeyName] = useState("Default");
  const [createdKey, setCreatedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const fetchKeys = useCallback(async () => {
    try {
      const res = await fetch("/api/workspace/api-keys");
      if (res.ok) {
        const data = await res.json() as ApiKeysResponse;
        setKeys(data.keys ?? []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchKeys();
  }, [fetchKeys]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/workspace/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newKeyName }),
      });
      if (res.ok) {
        const data = await res.json() as CreateApiKeyResponse;
        setCreatedKey(data.key);
        setKeys((prev) => [data.apiKey, ...prev]);
        setShowCreate(false);
        setNewKeyName("Default");
      }
    } catch {
      // ignore
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (id: string) => {
    if (!confirm("Revoke this API key? This cannot be undone.")) return;
    try {
      const res = await fetch(`/api/workspace/api-keys/${id}`, { method: "DELETE" });
      if (res.ok) {
        setKeys((prev) => prev.filter((k) => k.id !== id));
      }
    } catch {
      // ignore
    }
  };

  const handleCopy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">API Keys</h1>
          <p className="text-slate-400 mt-1 text-sm">Manage keys for the OGKit image generation API</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          + Create Key
        </button>
      </div>

      {/* One-time key reveal */}
      {createdKey && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-5 mb-6">
          <div className="flex items-start gap-3">
            <span className="text-amber-400 text-xl shrink-0">⚠</span>
            <div className="flex-1 min-w-0">
              <p className="text-amber-300 font-semibold text-sm mb-1">Save your API key now</p>
              <p className="text-amber-200/70 text-xs mb-3">
                This is the only time the full key will be shown. Store it somewhere safe.
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 bg-slate-900 rounded-lg px-3 py-2 text-sm text-indigo-300 font-mono truncate">
                  {createdKey}
                </code>
                <button
                  onClick={() => void handleCopy(createdKey)}
                  className="shrink-0 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium px-3 py-2 rounded-lg transition-colors"
                >
                  {copied ? "Copied!" : "Copy"}
                </button>
              </div>
            </div>
          </div>
          <button
            onClick={() => setCreatedKey(null)}
            className="mt-3 text-xs text-amber-400/70 hover:text-amber-400"
          >
            I&apos;ve saved it, dismiss
          </button>
        </div>
      )}

      {/* Create modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 w-full max-w-md mx-4">
            <h2 className="text-white font-semibold mb-4">Create API Key</h2>
            <form onSubmit={(e) => void handleCreate(e)} className="space-y-4">
              <div>
                <label className="block text-sm text-slate-300 mb-1">Key Name</label>
                <input
                  type="text"
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-indigo-500"
                  placeholder="e.g. Production, Development"
                  required
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="flex-1 text-sm text-slate-400 bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="flex-1 text-sm text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 px-4 py-2 rounded-lg transition-colors"
                >
                  {creating ? "Creating…" : "Create Key"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Keys table */}
      {loading ? (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 animate-pulse space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="h-12 bg-slate-800 rounded" />
          ))}
        </div>
      ) : keys.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center bg-slate-900 border border-slate-800 rounded-xl">
          <span className="text-4xl mb-3">⚷</span>
          <p className="text-slate-400 text-sm">No API keys yet. Create one to start using the API.</p>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-800">
              <tr>
                <th className="text-left text-xs text-slate-500 font-medium px-5 py-3">Name</th>
                <th className="text-left text-xs text-slate-500 font-medium px-5 py-3">Key</th>
                <th className="text-left text-xs text-slate-500 font-medium px-5 py-3">Last Used</th>
                <th className="text-left text-xs text-slate-500 font-medium px-5 py-3">Created</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {keys.map((key) => (
                <tr key={key.id}>
                  <td className="px-5 py-4 text-slate-200 font-medium">{key.name}</td>
                  <td className="px-5 py-4 font-mono text-indigo-300 text-xs">
                    {key.keyPrefix}••••••••
                  </td>
                  <td className="px-5 py-4 text-slate-400 text-xs">
                    {key.lastUsedAt ? new Date(key.lastUsedAt).toLocaleDateString() : "Never"}
                  </td>
                  <td className="px-5 py-4 text-slate-400 text-xs">
                    {new Date(key.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-5 py-4 text-right">
                    <button
                      onClick={() => void handleRevoke(key.id)}
                      className="text-xs text-red-400 hover:text-red-300 transition-colors"
                    >
                      Revoke
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Quick start */}
      <div className="mt-8 bg-slate-900 border border-slate-800 rounded-xl p-6">
        <h3 className="text-white font-semibold text-sm mb-3">Usage</h3>
        <pre className="bg-slate-800 rounded-lg p-4 text-xs text-slate-300 overflow-x-auto font-mono whitespace-pre">{`curl -X POST https://ogkit.io/api/v1/generate \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"templateId":"tmpl_xxx","variables":{"title":"Hello World"}}'`}</pre>
      </div>
    </div>
  );
}
