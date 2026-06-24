"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { cn } from "@/lib/utils";
import { Home, LayoutDashboard, LogOut, Shield } from "lucide-react";

type PortalNavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
};

const PORTAL_NAV: Record<"staff" | "admin" | "super", PortalNavItem[]> = {
  staff: [
    { href: "/staff", label: "Dashboard", icon: LayoutDashboard, exact: true },
    { href: "/", label: "Patient site", icon: Home },
  ],
  admin: [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
    { href: "/", label: "Patient site", icon: Home },
  ],
  super: [
    { href: "/super", label: "Dashboard", icon: Shield, exact: true },
    { href: "/", label: "Patient site", icon: Home },
  ],
};

export function PortalShell({
  title,
  subtitle,
  children,
  actions,
  className,
  variant = "staff",
  onLogout,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
  variant?: "staff" | "admin" | "super";
  onLogout?: () => void;
}) {
  const pathname = usePathname();
  const items = PORTAL_NAV[variant];

  return (
    <div className={cn("flex min-h-screen flex-col page-shell", className)}>
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="flex items-center justify-between gap-2 px-3 py-2.5 sm:px-4">
          <BrandLogo size="sm" href="/" />
          <nav className="flex items-center gap-0.5 sm:gap-1">
            {items.map((item) => {
              const Icon = item.icon;
              const active = item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium sm:gap-1.5 sm:px-3 sm:py-2 sm:text-sm",
                    active
                      ? "bg-blue-600 text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="hidden sm:inline">{item.label}</span>
                </Link>
              );
            })}
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="ml-0.5 inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-red-50 hover:text-red-700 sm:ml-1 sm:gap-1.5 sm:px-3 sm:py-2 sm:text-sm"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Log out</span>
              </button>
            )}
          </nav>
        </div>
      </header>

      <div className="border-b border-slate-200 bg-white">
        <div className="flex items-start justify-between gap-3 px-3 py-4 sm:px-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              {variant === "staff" && "Staff portal"}
              {variant === "admin" && "Facility admin"}
              {variant === "super" && "Platform admin"}
            </p>
            <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
            {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
          </div>
          {actions && <div className="flex items-center gap-1">{actions}</div>}
        </div>
      </div>

      <main className="flex-1 px-3 py-4 sm:px-4 sm:py-5">{children}</main>
    </div>
  );
}
