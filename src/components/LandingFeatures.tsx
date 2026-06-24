import Link from "next/link";
import {
  Activity,
  GitCompare,
  CalendarCheck,
  Stethoscope,
  Sparkles,
} from "lucide-react";

const FEATURES: {
  icon: typeof Activity;
  title: string;
  description: string;
  href?: string;
}[] = [
  {
    icon: Activity,
    title: "Live wait times",
    description: "See queue length and estimated wait before you leave home.",
  },
  {
    icon: GitCompare,
    title: "Compare facilities",
    description: "Pick up to three clinics side by side — wait, services, and hours.",
    href: "/compare",
  },
  {
    icon: CalendarCheck,
    title: "Book a slot",
    description: "Reserve physician or lab appointments without creating an account.",
  },
  {
    icon: Stethoscope,
    title: "Who's on duty",
    description: "Physician schedules, lab tests, and service status updated by staff.",
  },
];

export function LandingFeatures() {
  return (
    <section className="landing-features rounded-2xl border border-blue-100 bg-white p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-blue-600">
            <Sparkles className="h-3.5 w-3.5" />
            Why MediQueue
          </p>
          <h2 className="mt-1 text-lg font-semibold text-slate-900">
            Everything you need before you go
          </h2>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((feature) => {
          const Icon = feature.icon;
          const inner = (
            <>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/20">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-3 font-semibold text-slate-900">{feature.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                {feature.description}
              </p>
            </>
          );

          if (feature.href) {
            return (
              <Link
                key={feature.title}
                href={feature.href}
                className="landing-feature-card rounded-xl p-4 transition hover:border-blue-200 hover:shadow-md"
              >
                {inner}
              </Link>
            );
          }

          return (
            <div key={feature.title} className="landing-feature-card rounded-xl p-4">
              {inner}
            </div>
          );
        })}
      </div>
    </section>
  );
}
