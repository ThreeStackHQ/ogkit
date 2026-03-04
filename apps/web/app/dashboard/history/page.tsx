"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";

interface ImageRecord {
  id: string;
  status: string;
  cdnUrl: string | null;
  renderMs: number | null;
  createdAt: string;
  templateName: string | null;
}

interface ImagesResponse {
  images: ImageRecord[];
  page: number;
  total: number;
  totalPages: number;
}

const STATUS_OPTIONS = [
  { value: "all", label: "All Status" },
  { value: "done", label: "Ready" },
  { value: "processing", label: "Processing" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
];

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    done: "bg-green-500/20 text-green-400 border border-green-500/30",
    processing: "bg-amber-500/20 text-amber-400 border border-amber-500/30",
    pending: "bg-amber-500/20 text-amber-400 border border-amber-500/30",
    failed: "bg-red-500/20 text-red-400 border border-red-500/30",
  };
  const labels: Record<string, string> = {
    done: "ready",
    processing: "processing",
    pending: "pending",
    failed: "failed",
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
        styles[status] ?? styles.failed
      }`}
    >
      {labels[status] ?? status}
    </span>
  );
}

function ImageCard({ image }: { image: ImageRecord }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!image.cdnUrl) return;
    await navigator.clipboard.writeText(image.cdnUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Gradient based on first char of id for color variety
  const gradients = [
    "from-indigo-900/60 via-slate-800 to-slate-900",
    "from-violet-900/60 via-slate-800 to-slate-900",
    "from-blue-900/60 via-slate-800 to-slate-900",
    "from-purple-900/60 via-slate-800 to-slate-900",
    "from-sky-900/60 via-slate-800 to-slate-900",
  ];
  const grad = gradients[image.id.charCodeAt(0) % gradients.length];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden group">
      {/* Preview */}
      <div
        className={`w-full aspect-[1200/630] bg-gradient-to-br ${grad} flex items-center justify-center relative overflow-hidden`}
      >
        {image.cdnUrl && image.status === "done" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image.cdnUrl}
            alt={image.templateName ?? "Generated image"}
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />
        ) : (
          <div className="flex flex-col items-center gap-2 text-slate-500">
            {image.status === "processing" || image.status === "pending" ? (
              <>
                <svg
                  className="w-6 h-6 animate-spin"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
                <span className="text-xs">Generating…</span>
              </>
            ) : (
              <>
                <span className="text-2xl">⚠</span>
                <span className="text-xs">Failed</span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <p className="text-white text-sm font-medium truncate">
            {image.templateName ?? <span className="text-slate-500 italic">Deleted template</span>}
          </p>
          <StatusBadge status={image.status} />
        </div>

        <p className="text-slate-500 text-xs mb-3">
          {new Date(image.createdAt).toLocaleString()}{" "}
          {image.renderMs != null && (
            <span className="text-slate-600">· {image.renderMs}ms</span>
          )}
        </p>

        {/* Actions */}
        <div className="flex gap-2">
          {image.cdnUrl && image.status === "done" && (
            <a
              href={image.cdnUrl}
              download
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 text-center text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg transition-colors"
            >
              Download
            </a>
          )}
          {image.cdnUrl && (
            <button
              onClick={() => void handleCopy()}
              className="flex-1 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg transition-colors"
            >
              {copied ? "Copied!" : "Copy URL"}
            </button>
          )}
          {!image.cdnUrl && (
            <div className="flex-1 text-center text-xs text-slate-600 py-1.5">
              No URL available
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function HistoryPage() {
  const [images, setImages] = useState<ImageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const fetchImages = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        status: statusFilter,
        search: search,
      });
      const res = await fetch(`/api/dashboard/images?${params.toString()}`);
      if (res.ok) {
        const data = await res.json() as ImagesResponse;
        setImages(data.images ?? []);
        setTotalPages(data.totalPages ?? 1);
        setTotal(data.total ?? 0);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, search]);

  useEffect(() => {
    void fetchImages();
  }, [fetchImages]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput);
  };

  const handleStatusChange = (value: string) => {
    setStatusFilter(value);
    setPage(1);
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Image History</h1>
        <p className="text-slate-400 mt-1 text-sm">
          All generated OG images across your templates
          {total > 0 && <span className="text-slate-500"> · {total.toLocaleString()} total</span>}
        </p>
      </div>

      {/* Filter bar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <form onSubmit={handleSearchSubmit} className="flex gap-2 flex-1">
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by template name…"
            className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            className="px-4 py-2 text-sm text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
          >
            Search
          </button>
        </form>
        <select
          value={statusFilter}
          onChange={(e) => handleStatusChange(e.target.value)}
          className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-300 focus:outline-none focus:border-indigo-500"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden animate-pulse">
              <div className="w-full aspect-[1200/630] bg-slate-800" />
              <div className="p-4">
                <div className="h-4 bg-slate-800 rounded w-3/4 mb-2" />
                <div className="h-3 bg-slate-800 rounded w-1/2 mb-3" />
                <div className="h-8 bg-slate-800 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : images.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-3xl mb-4">
            🖼️
          </div>
          <h3 className="text-white font-semibold text-lg mb-2">No images found</h3>
          <p className="text-slate-400 text-sm mb-6 max-w-sm">
            {search || statusFilter !== "all"
              ? "Try adjusting your search or filter."
              : "Generate your first OG image by calling the API with a template."}
          </p>
          {!search && statusFilter === "all" && (
            <Link
              href="/dashboard/templates"
              className="text-sm text-indigo-400 hover:text-indigo-300"
            >
              Browse templates →
            </Link>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 mb-8">
            {images.map((img) => (
              <ImageCard key={img.id} image={img} />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 text-sm text-slate-300 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors"
              >
                ← Previous
              </button>
              <span className="text-sm text-slate-400">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1.5 text-sm text-slate-300 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors"
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
