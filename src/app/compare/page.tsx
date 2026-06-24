import { Suspense } from "react";
import { PublicShell } from "@/components/PublicShell";
import CompareContent from "./CompareContent";

export default function ComparePage() {
  return (
    <PublicShell wide>
      <Suspense fallback={<p className="text-center text-slate-500">Loading comparison...</p>}>
        <CompareContent />
      </Suspense>
    </PublicShell>
  );
}
