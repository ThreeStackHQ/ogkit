import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <div className="min-h-screen bg-slate-950 p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white">OGKit Dashboard</h1>
            <p className="text-slate-400 mt-1">Welcome back, {session.user.name || session.user.email}</p>
          </div>
          <div className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium">
            Free Plan
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <h3 className="text-slate-400 text-sm font-medium mb-1">Total Images</h3>
            <p className="text-3xl font-bold text-white">0</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <h3 className="text-slate-400 text-sm font-medium mb-1">This Month</h3>
            <p className="text-3xl font-bold text-white">0</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <h3 className="text-slate-400 text-sm font-medium mb-1">Avg Render Time</h3>
            <p className="text-3xl font-bold text-white">—</p>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Quick Start</h2>
          <p className="text-slate-400">
            Use the API to generate OG images. Check your API key in workspace settings.
          </p>
          <div className="mt-4 bg-slate-800 rounded-lg p-4 font-mono text-sm text-slate-300">
            POST /api/v1/generate
          </div>
        </div>
      </div>
    </div>
  );
}
