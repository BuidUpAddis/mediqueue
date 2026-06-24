import { cn } from "@/lib/utils";
import { Activity } from "lucide-react";
import Link from "next/link";

export function BrandLogo({
  size = "md",
  showRegion = true,
  light = false,
  href = "/",
  className,
}: {
  size?: "sm" | "md" | "lg";
  showRegion?: boolean;
  light?: boolean;
  href?: string;
  className?: string;
}) {
  const sizes = {
    sm: { box: "h-8 w-8 rounded-lg", icon: "h-4 w-4", title: "text-base", sub: "text-[9px]" },
    md: { box: "h-9 w-9 rounded-xl", icon: "h-4 w-4", title: "text-lg", sub: "text-[10px]" },
    lg: { box: "h-11 w-11 rounded-xl", icon: "h-5 w-5", title: "text-xl", sub: "text-[10px]" },
  }[size];

  const inner = (
    <>
      <span
        className={cn(
          "flex shrink-0 items-center justify-center bg-blue-600",
          sizes.box
        )}
      >
        <Activity className={cn("text-white", sizes.icon)} strokeWidth={2.5} />
      </span>
      <div className="min-w-0 text-left">
        <p
          className={cn(
            "font-semibold leading-none tracking-tight",
            sizes.title,
            light ? "text-white" : "text-slate-900"
          )}
        >
          MediQueue
        </p>
        {showRegion && (
          <p
            className={cn(
              "mt-0.5 font-medium uppercase tracking-wider",
              sizes.sub,
              light ? "text-blue-200" : "text-slate-500"
            )}
          >
            Rwanda
          </p>
        )}
      </div>
    </>
  );

  if (href) {
    return (
      <Link href={href} className={cn("flex items-center gap-2.5", className)}>
        {inner}
      </Link>
    );
  }

  return <div className={cn("flex items-center gap-2.5", className)}>{inner}</div>;
}

export function MedicalTrustStrip({ light = false }: { light?: boolean }) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs",
        light ? "text-blue-100" : "text-slate-500"
      )}
    >
      <span>Live facility data</span>
      <span className="hidden sm:inline text-slate-300">·</span>
      <span>No app download</span>
      <span className="hidden sm:inline text-slate-300">·</span>
      <span>Anonymous for patients</span>
    </div>
  );
}
