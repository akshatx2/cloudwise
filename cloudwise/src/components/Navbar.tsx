"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cloud } from "lucide-react";
import { PROJECT_META } from "@/lib/config";

const NAV_LINKS = [
  { href: "/", label: "Advisor" },
  { href: "/compare", label: "Compare" },
  { href: "/how-we-decide", label: "How we decide" },
];

export default function Navbar() {
  const pathname = usePathname();

  return (
    <header className="no-print sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 font-semibold text-zinc-900 tracking-tight"
          >
            <Cloud className="w-5 h-5 text-blue-700" strokeWidth={2} />
            <span>{PROJECT_META.appName}</span>
          </Link>

          <nav className="flex items-center gap-1">
            {NAV_LINKS.map((link) => {
              const active =
                link.href === "/"
                  ? pathname === "/" || pathname.startsWith("/scenario/")
                  : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                    active
                      ? "bg-zinc-100 text-zinc-900"
                      : "text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-xs text-zinc-500">
          <span className="font-medium text-zinc-700">{PROJECT_META.studentName}</span>
          <span className="text-zinc-300">·</span>
          <span className="font-mono">{PROJECT_META.rollNo}</span>
        </div>
      </div>
    </header>
  );
}
