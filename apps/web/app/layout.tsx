import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OGKit — Open Graph Image Generation API",
  description: "Generate beautiful Open Graph images via API",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-950 text-white min-h-screen">{children}</body>
    </html>
  );
}
