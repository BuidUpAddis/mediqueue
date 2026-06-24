import { MapPin } from "lucide-react";
import { BrandLogo, MedicalTrustStrip } from "@/components/BrandLogo";

export function AuthShell({
  children,
  variant = "default",
}: {
  children: React.ReactNode;
  variant?: "default" | "staff" | "admin" | "super";
}) {
  const badge = {
    default: "Staff portal",
    staff: "Quick updates",
    admin: "Facility admin",
    super: "Platform admin",
  }[variant];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4 sm:px-10">
        <BrandLogo size="md" />
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">
          <MapPin className="h-3.5 w-3.5" />
          {badge}
        </span>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        {children}
      </main>

      <footer className="border-t border-slate-200 bg-white px-4 py-6">
        <MedicalTrustStrip />
      </footer>
    </div>
  );
}
