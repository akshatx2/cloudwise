import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import { PROJECT_META } from "@/lib/config";

export const metadata: Metadata = {
  title: "CloudWise — Service Model & Cost Advisor",
  description:
    "ABES Cloud cost comparison, service/deployment model advisor, and 24-hour elasticity simulator.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {children}
        </main>
        <footer className="no-print border-t border-zinc-200 bg-white mt-12">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-zinc-500">
            <span>
              {PROJECT_META.appName} · {PROJECT_META.courseCode} Cloud Hackathon 2026
            </span>
            <span>
              {PROJECT_META.studentName} ({PROJECT_META.rollNo}) · {PROJECT_META.section}
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
