import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "OGKit — Open Graph Image Generation API",
  description:
    "Generate beautiful Open Graph images programmatically via API. HTML templates, dynamic variables, <300ms render, global CDN. Start free.",
  keywords: ["open graph images", "og image api", "social card generator", "meta image api"],
  openGraph: {
    title: "OGKit — Open Graph Image Generation API",
    description:
      "Generate beautiful OG images via API. HTML templates, dynamic variables, sub-300ms render.",
    type: "website",
    url: "https://ogkit.io",
  },
  twitter: {
    card: "summary_large_image",
    title: "OGKit — Open Graph Image Generation API",
    description: "Generate beautiful OG images via API. HTML templates, <300ms render, CDN hosting.",
  },
};

const FEATURES = [
  {
    icon: "◧",
    title: "Template Engine",
    desc: "Write HTML/CSS templates with full styling control. Pixel-perfect OG images from your own designs.",
  },
  {
    icon: "{}",
    title: "Dynamic Variables",
    desc: "Inject title, description, author, or any custom data using simple {{variable}} syntax.",
  },
  {
    icon: "⚡",
    title: "<300ms Render",
    desc: "Chromium-powered headless rendering optimised for speed. Average render time under 300ms.",
  },
  {
    icon: "☁",
    title: "CDN Hosting",
    desc: "Every image served from a global edge CDN. Instant load times worldwide, no self-hosting needed.",
  },
  {
    icon: "◈",
    title: "Analytics",
    desc: "Track generation volume, render latency, error rates, and CDN bandwidth per template.",
  },
  {
    icon: "⚙",
    title: "Webhooks",
    desc: "Get notified when images are ready or fail. Build async pipelines with real-time callbacks.",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Create a Template",
    desc: "Write an HTML template in the dashboard. Use {{title}}, {{author}} or any variable you need.",
  },
  {
    step: "02",
    title: "Call the API",
    desc: "POST to /api/v1/generate with your template ID and variable values. Takes <300ms.",
  },
  {
    step: "03",
    title: "Get a CDN URL",
    desc: "The API returns a permanent CDN URL. Use it in your <meta> tags. Done.",
  },
];

const COMPARISON = [
  {
    name: "OGKit",
    price: "$9/mo",
    features: ["10,000 images/mo", "Unlimited templates", "Custom HTML/CSS", "CDN hosting", "Analytics", "Webhooks"],
    highlight: true,
  },
  {
    name: "Bannerbear",
    price: "$49/mo",
    features: ["2,000 images/mo", "Unlimited templates", "Limited customization", "CDN hosting", "Analytics", "No webhooks"],
    highlight: false,
  },
  {
    name: "Placid",
    price: "$29/mo",
    features: ["2,000 images/mo", "10 templates", "GUI editor only", "CDN hosting", "Basic analytics", "No webhooks"],
    highlight: false,
  },
];

const PRICING = [
  {
    name: "Free",
    price: "$0",
    period: "/mo",
    desc: "Perfect for side projects",
    limit: "100 images / month",
    features: ["5 templates", "Custom HTML", "CDN hosting", "API access", "Community support"],
    cta: "Start Free",
    href: "/signup",
    highlight: false,
  },
  {
    name: "Pro",
    price: "$9",
    period: "/mo",
    desc: "For indie makers & small teams",
    limit: "10,000 images / month",
    features: [
      "50 templates",
      "Custom HTML/CSS",
      "CDN hosting",
      "Analytics dashboard",
      "Webhooks",
      "Email support",
    ],
    cta: "Get Pro",
    href: "/signup?plan=pro",
    highlight: true,
  },
  {
    name: "Business",
    price: "$29",
    period: "/mo",
    desc: "For growing products",
    limit: "Unlimited images",
    features: [
      "Unlimited templates",
      "Custom HTML/CSS",
      "CDN hosting",
      "Full analytics",
      "Webhooks",
      "Priority support",
    ],
    cta: "Get Business",
    href: "/signup?plan=business",
    highlight: false,
  },
];

const TESTIMONIALS = [
  {
    name: "Alex Tanner",
    handle: "@alextanner",
    role: "Founder, ShipFast Clone",
    text: "OGKit saved me hours. I set up a template, wired it to my blog API, and every post now has a perfect OG image. $9/mo is a steal.",
  },
  {
    name: "Sara Kim",
    handle: "@sarakim_dev",
    role: "Solo indie hacker",
    text: "Tried Bannerbear first — the price was wild for my stage. OGKit gives me the same power at a fraction of the cost. The HTML template approach is genius.",
  },
  {
    name: "Marcus Bell",
    handle: "@mbell_builds",
    role: "Product Engineer",
    text: "We generate dynamic OG images for 50k product pages. The API is blazing fast (<200ms in prod) and the CDN URLs are stable. Exactly what we needed.",
  },
];

const CODE_SNIPPET = `curl -X POST https://ogkit.io/api/v1/generate \\
  -H "Authorization: Bearer og_live_xxx" \\
  -H "Content-Type: application/json" \\
  -d '{
    "templateId": "tmpl_blog_card",
    "variables": {
      "title": "My Awesome Post",
      "author": "Jane Doe",
      "tag": "Engineering"
    }
  }'

# Response
{
  "image": {
    "id": "img_xxx",
    "cdnUrl": "https://cdn.ogkit.io/img_xxx.png",
    "renderMs": 187,
    "status": "done"
  }
}`;

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Sticky nav */}
      <nav className="sticky top-0 z-50 bg-slate-950/90 backdrop-blur border-b border-slate-800/50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 bg-indigo-600 rounded-md flex items-center justify-center">
                <svg width="14" height="14" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <rect x="1" y="1" width="7" height="5" rx="1.5" fill="white" />
                  <rect x="10" y="1" width="7" height="5" rx="1.5" fill="white" opacity="0.6" />
                  <rect x="1" y="8" width="16" height="9" rx="1.5" fill="white" opacity="0.8" />
                </svg>
              </div>
              <span className="font-bold text-white">OGKit</span>
            </div>
            <div className="hidden md:flex items-center gap-6 text-sm text-slate-400">
              <a href="#features" className="hover:text-white transition-colors">Features</a>
              <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
              <a href="#how-it-works" className="hover:text-white transition-colors">How it works</a>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm text-slate-400 hover:text-white transition-colors">
              Sign In
            </Link>
            <Link
              href="/signup"
              className="text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Start Free
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-950/40 via-slate-950 to-slate-950 pointer-events-none" />
        <div className="absolute top-20 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-20 pb-16">
          <div className="max-w-3xl mx-auto text-center mb-12">
            <div className="inline-flex items-center gap-2 bg-indigo-600/10 border border-indigo-500/30 text-indigo-400 text-xs font-medium px-3 py-1.5 rounded-full mb-6">
              <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full" />
              API-first OG image generation
            </div>
            <h1 className="text-5xl md:text-6xl font-bold text-white leading-tight mb-6">
              Generate OG Images{" "}
              <span className="text-indigo-400">via API</span>
            </h1>
            <p className="text-xl text-slate-400 mb-10 max-w-xl mx-auto">
              Programmatically generate beautiful Open Graph images from HTML templates.
              Sub-300ms render, global CDN, and a dead-simple API.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/signup"
                className="text-base font-semibold bg-indigo-600 hover:bg-indigo-700 text-white px-7 py-3.5 rounded-xl transition-colors"
              >
                Start for free →
              </Link>
              <a
                href="#how-it-works"
                className="text-base font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 px-7 py-3.5 rounded-xl transition-colors"
              >
                See how it works
              </a>
            </div>
          </div>

          {/* Code snippet */}
          <div className="max-w-3xl mx-auto bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-800">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-red-500/60" />
                <div className="w-3 h-3 rounded-full bg-amber-500/60" />
                <div className="w-3 h-3 rounded-full bg-green-500/60" />
              </div>
              <span className="text-xs text-slate-500 ml-2">POST /api/v1/generate</span>
            </div>
            <pre className="p-5 text-sm text-slate-300 font-mono overflow-x-auto leading-relaxed whitespace-pre">
              {CODE_SNIPPET.split("\n").map((line, i) => {
                let colorClass = "text-slate-300";
                if (line.startsWith("curl") || line.startsWith("#")) colorClass = "text-slate-500";
                if (line.includes('"cdnUrl"') || line.includes('"renderMs"') || line.includes('"status"') || line.includes('"id":')) colorClass = "text-slate-300";
                if (line.includes("Bearer") || line.includes("Authorization")) colorClass = "text-indigo-300";
                if (line.includes('"image"') || line.includes('"templateId"') || line.includes('"variables"')) colorClass = "text-indigo-300";
                if (line.match(/"[^"]+": "[^"]+"/)) colorClass = "text-slate-200";
                if (line.includes("https://cdn")) colorClass = "text-green-400";
                if (line.match(/\d+,?$/)) colorClass = "text-amber-400";
                return (
                  <span key={i} className={colorClass}>
                    {line}
                    {"\n"}
                  </span>
                );
              })}
            </pre>
          </div>
        </div>
      </section>

      {/* Stats bar */}
      <section className="border-y border-slate-800 bg-slate-900/50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-2 md:grid-cols-4 gap-6">
          {[
            { value: "<300ms", label: "Avg render time" },
            { value: "99.9%", label: "Uptime SLA" },
            { value: "Global CDN", label: "Edge delivery" },
            { value: "Free to start", label: "No credit card" },
          ].map((s) => (
            <div key={s.label} className="text-center">
              <p className="text-2xl font-bold text-white mb-1">{s.value}</p>
              <p className="text-sm text-slate-400">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Everything you need to automate OG images
            </h2>
            <p className="text-slate-400 max-w-xl mx-auto">
              A complete platform for generating, hosting, and tracking Open Graph images at any scale.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="bg-slate-900 border border-slate-800 rounded-xl p-6 hover:border-indigo-500/40 transition-colors group"
              >
                <div className="w-10 h-10 rounded-lg bg-indigo-600/20 flex items-center justify-center text-indigo-400 text-lg mb-4 group-hover:bg-indigo-600/30 transition-colors">
                  {f.icon}
                </div>
                <h3 className="text-white font-semibold mb-2">{f.title}</h3>
                <p className="text-slate-400 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="py-20 px-4 sm:px-6 bg-slate-900/30">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">How it works</h2>
            <p className="text-slate-400">Three steps from zero to automated OG images.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {HOW_IT_WORKS.map((step, i) => (
              <div key={step.step} className="relative">
                {i < HOW_IT_WORKS.length - 1 && (
                  <div className="hidden md:block absolute top-6 left-full w-full h-px bg-gradient-to-r from-slate-700 to-transparent -translate-y-1/2 z-0" />
                )}
                <div className="relative z-10">
                  <div className="w-12 h-12 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-bold text-sm mb-4">
                    {step.step}
                  </div>
                  <h3 className="text-white font-semibold text-lg mb-2">{step.title}</h3>
                  <p className="text-slate-400 text-sm leading-relaxed">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Comparison */}
      <section className="py-20 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              The most affordable OG image API
            </h2>
            <p className="text-slate-400">
              Full features at a fraction of the cost of alternatives.
            </p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            <table className="w-full">
              <thead className="border-b border-slate-800">
                <tr>
                  <th className="text-left text-sm text-slate-400 font-medium px-6 py-4">Tool</th>
                  <th className="text-left text-sm text-slate-400 font-medium px-6 py-4">Price</th>
                  <th className="text-left text-sm text-slate-400 font-medium px-6 py-4">Images / mo</th>
                  <th className="text-left text-sm text-slate-400 font-medium px-6 py-4">Custom HTML</th>
                  <th className="text-left text-sm text-slate-400 font-medium px-6 py-4">Webhooks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {COMPARISON.map((row) => (
                  <tr
                    key={row.name}
                    className={row.highlight ? "bg-indigo-600/5" : ""}
                  >
                    <td className="px-6 py-4">
                      <span
                        className={`font-semibold ${
                          row.highlight ? "text-indigo-300" : "text-slate-300"
                        }`}
                      >
                        {row.name}
                        {row.highlight && (
                          <span className="ml-2 text-xs bg-indigo-600/30 text-indigo-300 px-2 py-0.5 rounded-full">
                            You are here
                          </span>
                        )}
                      </span>
                    </td>
                    <td className={`px-6 py-4 font-semibold ${row.highlight ? "text-indigo-300" : "text-slate-300"}`}>
                      {row.price}
                    </td>
                    <td className="px-6 py-4 text-slate-400 text-sm">{row.features[0]}</td>
                    <td className="px-6 py-4">
                      {row.features[2].includes("Limited") || row.features[2].includes("GUI") ? (
                        <span className="text-red-400 text-sm">Partial</span>
                      ) : (
                        <span className="text-green-400 text-sm">✓</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {row.features[5].includes("No") ? (
                        <span className="text-red-400 text-sm">✗</span>
                      ) : (
                        <span className="text-green-400 text-sm">✓</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20 px-4 sm:px-6 bg-slate-900/30">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">Simple pricing</h2>
            <p className="text-slate-400">
              Start free, scale as you grow. No hidden fees.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PRICING.map((plan) => (
              <div
                key={plan.name}
                className={`rounded-2xl p-7 relative ${
                  plan.highlight
                    ? "bg-indigo-600 border border-indigo-500"
                    : "bg-slate-900 border border-slate-800"
                }`}
              >
                {plan.highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="bg-indigo-400 text-indigo-950 text-xs font-bold px-3 py-1 rounded-full">
                      Most Popular
                    </span>
                  </div>
                )}
                <div className="mb-6">
                  <h3
                    className={`font-bold text-lg mb-1 ${
                      plan.highlight ? "text-white" : "text-white"
                    }`}
                  >
                    {plan.name}
                  </h3>
                  <p className={`text-sm mb-4 ${plan.highlight ? "text-indigo-200" : "text-slate-400"}`}>
                    {plan.desc}
                  </p>
                  <div className="flex items-baseline gap-1">
                    <span className={`text-4xl font-bold ${plan.highlight ? "text-white" : "text-white"}`}>
                      {plan.price}
                    </span>
                    <span className={plan.highlight ? "text-indigo-200" : "text-slate-400"}>
                      {plan.period}
                    </span>
                  </div>
                  <p className={`text-xs mt-2 font-medium ${plan.highlight ? "text-indigo-200" : "text-slate-400"}`}>
                    {plan.limit}
                  </p>
                </div>

                <ul className="space-y-2.5 mb-7">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <span className={`mt-0.5 shrink-0 ${plan.highlight ? "text-indigo-200" : "text-indigo-400"}`}>
                        ✓
                      </span>
                      <span className={plan.highlight ? "text-indigo-100" : "text-slate-300"}>
                        {f}
                      </span>
                    </li>
                  ))}
                </ul>

                <Link
                  href={plan.href}
                  className={`block text-center text-sm font-semibold py-2.5 rounded-xl transition-colors ${
                    plan.highlight
                      ? "bg-white text-indigo-700 hover:bg-indigo-50"
                      : "bg-indigo-600 hover:bg-indigo-700 text-white"
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Loved by indie makers
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <div
                key={t.handle}
                className="bg-slate-900 border border-slate-800 rounded-xl p-6"
              >
                <p className="text-slate-300 text-sm leading-relaxed mb-5">
                  &ldquo;{t.text}&rdquo;
                </p>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-indigo-700 flex items-center justify-center text-white text-sm font-bold shrink-0">
                    {t.name.charAt(0)}
                  </div>
                  <div>
                    <p className="text-white text-sm font-medium">{t.name}</p>
                    <p className="text-slate-400 text-xs">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 px-4 sm:px-6">
        <div className="max-w-2xl mx-auto text-center">
          <div className="bg-gradient-to-br from-indigo-900/40 via-slate-900 to-slate-900 border border-indigo-500/20 rounded-3xl p-12">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Start generating in minutes
            </h2>
            <p className="text-slate-400 mb-8">
              Free plan. No credit card. One API call away from perfect OG images.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/signup"
                className="text-base font-semibold bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3.5 rounded-xl transition-colors"
              >
                Start for free →
              </Link>
              <Link
                href="/login"
                className="text-base font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 px-8 py-3.5 rounded-xl transition-colors"
              >
                Sign In
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-10 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-7 h-7 bg-indigo-600 rounded-md flex items-center justify-center">
                  <svg width="14" height="14" viewBox="0 0 18 18" fill="none">
                    <rect x="1" y="1" width="7" height="5" rx="1.5" fill="white" />
                    <rect x="10" y="1" width="7" height="5" rx="1.5" fill="white" opacity="0.6" />
                    <rect x="1" y="8" width="16" height="9" rx="1.5" fill="white" opacity="0.8" />
                  </svg>
                </div>
                <span className="font-bold text-white">OGKit</span>
              </div>
              <p className="text-slate-400 text-sm">
                The API-first Open Graph image generation platform.
              </p>
            </div>
            <div>
              <h4 className="text-white font-semibold text-sm mb-3">Product</h4>
              <ul className="space-y-2">
                {["Features", "Pricing", "Changelog"].map((item) => (
                  <li key={item}>
                    <a href="#" className="text-slate-400 hover:text-white text-sm transition-colors">
                      {item}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold text-sm mb-3">Developers</h4>
              <ul className="space-y-2">
                {["API Docs", "Templates", "Webhooks", "Status"].map((item) => (
                  <li key={item}>
                    <a href="#" className="text-slate-400 hover:text-white text-sm transition-colors">
                      {item}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold text-sm mb-3">Company</h4>
              <ul className="space-y-2">
                {["About", "Blog", "Twitter", "Privacy"].map((item) => (
                  <li key={item}>
                    <a href="#" className="text-slate-400 hover:text-white text-sm transition-colors">
                      {item}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-slate-500 text-sm">
              © {new Date().getFullYear()} OGKit. All rights reserved.
            </p>
            <p className="text-slate-500 text-sm">
              Built for indie makers and fast teams.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
