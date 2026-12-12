import { Badge } from "@/components/ui/badge";
import type { EnrollmentStatus } from "./types";

const config = {
  PENDING: { label: "Pending", variant: "secondary" },
  ACTIVE: { label: "Active", variant: "default" },
  COMPLETED: { label: "Completed", variant: "outline" },
  CANCELLED: { label: "Cancelled", variant: "destructive" },
} as const;

export function EnrollmentStatusBadge({ status }: { status: EnrollmentStatus }) {
  const { label, variant } = config[status];
  return <Badge variant={variant}>{label}</Badge>;
}
