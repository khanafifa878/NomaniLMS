import { Badge } from "@/components/ui/badge";
import type { UserStatus } from "./types";

const statusConfig = {
  ACTIVE: { label: "Active", variant: "default" },
  SUSPENDED: { label: "Suspended", variant: "destructive" },
  PENDING: { label: "Pending", variant: "outline" },
} as const;

export function UserStatusBadge({ status }: { status: UserStatus }) {
  const { label, variant } = statusConfig[status];
  return <Badge variant={variant}>{label}</Badge>;
}
