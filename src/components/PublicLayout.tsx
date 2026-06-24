import Link from "next/link";
import { GitCompare, LogIn } from "lucide-react";
import { BrandLogo, MedicalTrustStrip } from "@/components/BrandLogo";

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-3 py-2.5 sm:px-4">
        <BrandLogo size="md" />
        <nav className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/compare"
            className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            <span className="inline-flex items-center gap-1.5">
              <GitCompare className="h-4 w-4" />
              <span className="hidden sm:inline">Compare</span>
            </span>
          </Link>
          <Link
            href="/login"
            className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            <span className="inline-flex items-center gap-1.5">
              <LogIn className="h-4 w-4" />
              <span className="hidden sm:inline">Staff portal</span>
              <span className="sm:hidden">Staff</span>
            </span>
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-3 py-5 sm:px-4">
        <MedicalTrustStrip />
        <p className="mt-3 text-center text-xs text-slate-400">
          MediQueue Rwanda · Built for Kigali
        </p>
      </div>
    </footer>
  );
}
