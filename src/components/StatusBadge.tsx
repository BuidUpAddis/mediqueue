import { cn } from "@/lib/utils";
import { STATUS_COLORS } from "@/lib/constants";
import type { ServiceStatus } from "@/generated/prisma/enums";

export function StatusBadge({
  status,
  label,
  className,
}: {
  status: ServiceStatus | "OPEN" | "LIMITED" | "CLOSED";
  label?: string;
  className?: string;
}) {
  const colors = STATUS_COLORS[status];
  const text = label ?? status.charAt(0) + status.slice(1).toLowerCase();

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 text-[11px] font-semibold",
        colors.bg,
        colors.text,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", colors.dot)} />
      {text}
    </span>
  );
}
