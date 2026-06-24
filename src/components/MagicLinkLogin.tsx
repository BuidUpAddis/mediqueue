"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Link2,
  Shield,
  Stethoscope,
  Copy,
  Check,
  UserRound,
} from "lucide-react";
import { cn } from "@/lib/utils";

type MagicLink = {
  id: string;
  name: string;
  role: string;
  subtitle: string;
  district?: string;
  href: string;
};

const ROLE_META = {
  STAFF: {
    label: "Staff",
    icon: Stethoscope,
    chip: "bg-blue-100 text-blue-800",
    ring: "ring-blue-200 hover:ring-blue-300",
  },
  FACILITY_ADMIN: {
    label: "Admin",
    icon: Building2,
    chip: "bg-sky-100 text-sky-800",
    ring: "ring-sky-200 hover:ring-sky-300",
  },
  SUPER_ADMIN: {
    label: "Super",
    icon: Shield,
    chip: "bg-indigo-100 text-indigo-800",
    ring: "ring-indigo-200 hover:ring-indigo-300",
  },
} as const;

export function MagicLinkLogin({
  roleFilter,
  title,
  subtitle,
  backHref = "/",
}: {
  roleFilter?: "staff" | "admin" | "super";
  title: string;
  subtitle?: string;
  backHref?: string;
}) {
  const [links, setLinks] = useState<MagicLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const params = roleFilter ? `?role=${roleFilter}` : "";
    fetch(`/api/auth/magic-links${params}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load access links");
        const data = await res.json();
        setLinks(data.links ?? []);
      })
      .catch(() => setError("Run npm run db:setup in the mediqueue folder, then refresh."))
      .finally(() => setLoading(false));
  }, [roleFilter]);

  const copyLink = async (link: MagicLink) => {
    await navigator.clipboard.writeText(link.href);
    setCopiedId(link.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 bg-blue-600 px-6 py-7 text-center text-white">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500">
            <UserRound className="h-6 w-6" strokeWidth={1.75} />
          </div>
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-2 text-sm text-blue-100">
            {subtitle ?? "Tap your profile — magic link, no password."}
          </p>
        </div>

        <div className="p-5 sm:p-6">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="auth-shimmer h-16 rounded-2xl border border-blue-100" />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-center text-sm text-amber-900">
              {error}
            </div>
          ) : links.length === 0 ? (
            <p className="text-center text-sm text-slate-500">No profiles found.</p>
          ) : (
            <ul className="space-y-2.5">
              {links.map((link, index) => {
                const meta = ROLE_META[link.role as keyof typeof ROLE_META];
                const Icon = meta?.icon ?? Link2;
                return (
                  <li
                    key={link.id}
                    className="auth-slide-up"
                    style={{ animationDelay: `${index * 0.06}s` }}
                  >
                    <div
                      className={cn(
                        "flex overflow-hidden rounded-2xl border border-slate-100 bg-slate-50/50 ring-1 ring-transparent transition hover:bg-white",
                        meta?.ring
                      )}
                    >
                      <Link
                        href={link.href}
                        className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3.5"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="min-w-0 flex-1 text-left">
                          <span className="block truncate font-semibold text-slate-900">
                            {link.name}
                          </span>
                          <span className="block truncate text-xs text-slate-500">
                            {link.subtitle}
                          </span>
                          {meta && (
                            <span
                              className={cn(
                                "mt-1 inline-block rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                                meta.chip
                              )}
                            >
                              {meta.label}
                            </span>
                          )}
                        </span>
                        <ArrowRight className="h-4 w-4 shrink-0 text-mq-primary" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => copyLink(link)}
                        className="flex w-11 shrink-0 items-center justify-center border-l border-slate-100 text-slate-400 hover:bg-mq-primary-soft hover:text-mq-primary"
                        title="Copy link"
                      >
                        {copiedId === link.id ? (
                          <Check className="h-4 w-4 text-blue-600" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <p className="mt-5 text-center text-xs text-slate-400">
            Secure magic links for pilot staff only
          </p>
          <Link
            href={backHref}
            className="mt-4 block text-center text-sm font-medium text-mq-primary hover:text-mq-primary-dark"
          >
            ← Back to find care
          </Link>
        </div>
      </div>
    </div>
  );
}
