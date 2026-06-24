import { PublicFooter, PublicHeader } from "@/components/PublicLayout";
import { cn } from "@/lib/utils";

export function PublicShell({
  children,
  wide = false,
}: {
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="page-shell flex min-h-screen flex-col">
      <PublicHeader />
      <main
        className={cn(
          "mx-auto w-full flex-1 px-3 py-5 sm:px-4 sm:py-6",
          wide ? "max-w-7xl" : "max-w-6xl"
        )}
      >
        {children}
      </main>
      <PublicFooter />
    </div>
  );
}
