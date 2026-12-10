import { Badge } from "@/components/ui/badge";
import type { BatchStatus } from "./types";

const config = {
  UPCOMING: { label: "Upcoming", variant: "secondary" },
  ONGOING: { label: "Ongoing", variant: "default" },
  COMPLETED: { label: "Completed", variant: "outline" },
  CANCELLED: { label: "Cancelled", variant: "destructive" },
} as const;

export function BatchStatusBadge({ status }: { status: BatchStatus }) {
  const { label, variant } = config[status];
  return <Badge variant={variant}>{label}</Badge>;
}
