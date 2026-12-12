import { formatFee } from "@/features/courses/course-utils";
import { EnrollmentStatusBadge } from "./enrollment-status-badge";
import type { Enrollment } from "./types";

interface EnrollmentListItemProps {
  title: string;
  subtitle: string;
  enrollment: Enrollment;
  onOpen: () => void;
}

export function EnrollmentListItem({ title, subtitle, enrollment, onOpen }: EnrollmentListItemProps) {
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 p-3 text-left transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{title}</span>
          <span className="block truncate text-xs text-muted-foreground">{subtitle}</span>
        </span>
        <span className="text-sm tabular-nums text-muted-foreground">{formatFee(enrollment.netPaise)}</span>
        <EnrollmentStatusBadge status={enrollment.status} />
      </button>
    </li>
  );
}
