import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db, workspaces, workspaceApiKeys, generatedImages, templates } from "@ogkit/db";
import { eq, desc, sql, inArray } from "@ogkit/db";
import Link from "next/link";

interface RecentImage {
  id: string;
  status: string;
  cdnUrl: string | null;
  renderMs: number | null;
  createdAt: Date;
  templateName: string | null;
}

async function getDashboardData(userId: string) {
  const workspace = await (db as any).query.workspaces.findFirst({
    where: eq(workspaces.userId, userId),
  });
  if (!workspace) return null;

  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [totalResult] = await (db as any)
    .select({ count: sql<number>`count(*)` })
    .from(generatedImages)
    .where(eq(generatedImages.workspaceId, workspace.id));

  const [monthResult] = await (db as any)
    .select({ count: sql<number>`count(*)` })
    .from(generatedImages)
    .where(
      sql`${generatedImages.workspaceId} = ${workspace.id} AND ${generatedImages.createdAt} >= ${startOfMonth}`
    );

  const [todayApiResult] = await (db as any)
    .select({ count: sql<number>`count(*)` })
    .from(generatedImages)
    .where(
      sql`${generatedImages.workspaceId} = ${workspace.id} AND ${generatedImages.createdAt} >= ${startOfToday}`
    );

  const [avgResult] = await (db as any)
    .select({ avg: sql<number>`avg(${generatedImages.renderMs})` })
    .from(generatedImages)
    .where(
      sql`${generatedImages.workspaceId} = ${workspace.id} AND ${generatedImages.status} = 'done'`
    );

  // Recent images
  const recentRaw = await (db as any).query.generatedImages.findMany({
    where: eq(generatedImages.workspaceId, workspace.id),
    orderBy: [desc(generatedImages.createdAt)],
    limit: 5,
  });

  // Fetch template names for the recent images
  const templateIds = [
    ...new Set(
      (recentRaw as Array<{ templateId: string | null }>)
        .map((img) => img.templateId)
        .filter((id): id is string => id !== null)
    ),
  ];
  const templateMap: Record<string, string> = {};
  if (templateIds.length > 0) {
    const tmplRows: Array<{ id: string; name: string }> = await (db as any)
      .select({ id: templates.id, name: templates.name })
      .from(templates)
      .where(inArray(templates.id, templateIds));
    for (const t of tmplRows) {
      templateMap[t.id] = t.name;
    }
  }

  const recent: RecentImage[] = recentRaw.map((img: any) => ({
    id: img.id,
    status: img.status,
    cdnUrl: img.cdnUrl,
    renderMs: img.renderMs,
    createdAt: img.createdAt,
    templateName: img.templateId ? (templateMap[img.templateId] ?? null) : null,
  }));

  // API key prefix
  const apiKey = await (db as any).query.workspaceApiKeys.findFirst({
    where: eq(workspaceApiKeys.workspaceId, workspace.id),
  });

  return {
    workspace,
    apiKeyPrefix: apiKey?.keyPrefix ?? null,
    totalImages: Number(totalResult?.count ?? 0),
    thisMonth: Number(monthResult?.count ?? 0),
    apiCallsToday: Number(todayApiResult?.count ?? 0),
    avgRenderMs: avgResult?.avg ? Math.round(Number(avgResult.avg)) : null,
    recent,
  };
}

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
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${styles[status] ?? styles.failed}`}>
      {labels[status] ?? status}
    </span>
  );
}

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const data = await getDashboardData(session.user.id);

  const kpis = [
    { label: "Total Images", value: data ? data.totalImages.toLocaleString() : "—" },
    { label: "This Month", value: data ? data.thisMonth.toLocaleString() : "—" },
    { label: "API Calls Today", value: data ? data.apiCallsToday.toLocaleString() : "—" },
    {
      label: "Avg Render Time",
      value: data?.avgRenderMs != null ? `${data.avgRenderMs}ms` : "—",
    },
  ];

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-slate-400 mt-1 text-sm">
          Welcome back, {session.user.name ?? session.user.email}
        </p>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <p className="text-slate-400 text-xs font-medium uppercase tracking-wider mb-2">
              {kpi.label}
            </p>
            <p className="text-3xl font-bold text-white">{kpi.value}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-5 gap-6 mb-8">
        {/* Quick start */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6">
          <h2 className="text-base font-semibold text-white mb-1">Quick Start</h2>
          <p className="text-slate-400 text-sm mb-4">
            Generate OG images by calling the API with your key.
          </p>

          {data?.apiKeyPrefix ? (
            <>
              <p className="text-xs text-slate-500 mb-1 font-medium uppercase tracking-wider">Your API Key</p>
              <div className="bg-slate-800 rounded-lg px-4 py-3 font-mono text-sm text-indigo-300 mb-4 flex items-center justify-between gap-2">
                <span>{data.apiKeyPrefix}••••••••</span>
                <Link
                  href="/dashboard/api-keys"
                  className="text-xs text-slate-400 hover:text-white transition-colors shrink-0"
                >
                  Manage
                </Link>
              </div>
            </>
          ) : (
            <div className="bg-slate-800 rounded-lg px-4 py-3 text-sm text-slate-400 mb-4">
              No API key yet.{" "}
              <Link href="/dashboard/api-keys" className="text-indigo-400 hover:underline">
                Create one →
              </Link>
            </div>
          )}

          <p className="text-xs text-slate-500 mb-1 font-medium uppercase tracking-wider">
            Example Request
          </p>
          <div className="bg-slate-800 rounded-lg p-3 font-mono text-xs text-slate-300 overflow-x-auto">
            <span className="text-indigo-400">POST</span>{" "}
            <span className="text-slate-200">/api/v1/generate</span>
            <br />
            <span className="text-slate-500">Authorization: Bearer {"{your_key}"}</span>
            <br />
            <br />
            <span className="text-slate-500">{"{"}</span>
            <br />
            {"  "}
            <span className="text-green-400">&quot;templateId&quot;</span>
            <span className="text-slate-500">: </span>
            <span className="text-amber-400">&quot;tmpl_xxx&quot;</span>
            <span className="text-slate-500">,</span>
            <br />
            {"  "}
            <span className="text-green-400">&quot;variables&quot;</span>
            <span className="text-slate-500">: {"{"}</span>
            <span className="text-green-400">&quot;title&quot;</span>
            <span className="text-slate-500">: </span>
            <span className="text-amber-400">&quot;Hello&quot;</span>
            <span className="text-slate-500">{"}"}</span>
            <br />
            <span className="text-slate-500">{"}"}</span>
          </div>
        </div>

        {/* Recent images */}
        <div className="lg:col-span-3 bg-slate-900 border border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-white">Recent Images</h2>
            <Link
              href="/dashboard/history"
              className="text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
            >
              View all →
            </Link>
          </div>

          {data?.recent && data.recent.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-800">
                    <th className="text-left text-xs text-slate-500 font-medium pb-2">Template</th>
                    <th className="text-left text-xs text-slate-500 font-medium pb-2">Status</th>
                    <th className="text-left text-xs text-slate-500 font-medium pb-2">Render</th>
                    <th className="text-left text-xs text-slate-500 font-medium pb-2">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {data.recent.map((img) => (
                    <tr key={img.id}>
                      <td className="py-3 text-slate-300 truncate max-w-[140px]">
                        {img.templateName ?? <span className="text-slate-500 italic">deleted</span>}
                      </td>
                      <td className="py-3">
                        <StatusBadge status={img.status} />
                      </td>
                      <td className="py-3 text-slate-400">
                        {img.renderMs != null ? `${img.renderMs}ms` : "—"}
                      </td>
                      <td className="py-3 text-slate-500 text-xs whitespace-nowrap">
                        {new Date(img.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center text-2xl mb-3">
                🖼️
              </div>
              <p className="text-slate-400 text-sm mb-2">No images yet</p>
              <Link
                href="/dashboard/templates"
                className="text-sm text-indigo-400 hover:text-indigo-300"
              >
                Create a template to get started →
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
