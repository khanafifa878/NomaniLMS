import { Badge } from "@/components/ui/badge";
import type { CourseStatus } from "./types";

const config = {
  PUBLISHED: { label: "Published", variant: "default" },
  DRAFT: { label: "Draft", variant: "secondary" },
  ARCHIVED: { label: "Archived", variant: "outline" },
} as const;

export function CourseStatusBadge({ status }: { status: CourseStatus }) {
  const { label, variant } = config[status];
  return <Badge variant={variant}>{label}</Badge>;
}
