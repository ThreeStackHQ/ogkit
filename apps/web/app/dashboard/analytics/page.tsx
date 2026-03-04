export default function AnalyticsPage() {
  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Analytics</h1>
        <p className="text-slate-400 mt-1 text-sm">
          Image generation stats, API usage, and performance metrics
        </p>
      </div>

      <div className="flex flex-col items-center justify-center py-24 text-center">
        <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-3xl mb-4">
          ◈
        </div>
        <h3 className="text-white font-semibold text-lg mb-2">Analytics coming soon</h3>
        <p className="text-slate-400 text-sm max-w-sm">
          Detailed charts for image generation volume, render times, error rates, and CDN bandwidth
          will appear here.
        </p>
      </div>
    </div>
  );
}
