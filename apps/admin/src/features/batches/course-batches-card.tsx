import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarRange, Plus } from "lucide-react";
import { Link } from "react-router";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { Course } from "@/features/courses/types";
import { BatchFormSheet } from "./batch-form-sheet";
import { BatchStatusBadge } from "./batch-status-badge";
import { formatDateRange, modeLabel, seatsLabel } from "./batch-utils";
import { fetchBatches } from "./batches-api";

export function CourseBatchesCard({ course }: { course: Course }) {
  const [addOpen, setAddOpen] = useState(false);
  const archived = course.status === "ARCHIVED";

  const query = useQuery({
    queryKey: ["batches", { panel: "course", courseId: course.id }],
    queryFn: () => fetchBatches({ search: "", status: "", courseId: course.id, page: 1, pageSize: 50 }),
  });

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle>Batches</CardTitle>
        <Button
          size="sm"
          onClick={() => setAddOpen(true)}
          disabled={archived}
          title={archived ? "Restore the course to add batches" : undefined}
        >
          <Plus aria-hidden="true" />
          Add batch
        </Button>
      </CardHeader>
      <CardContent>
        {query.isPending ? (
          <div role="status" aria-label="Loading batches" className="space-y-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : query.isError ? (
          <Alert variant="destructive">
            <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
              <span>Could not load the batches. Please try again.</span>
              <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
                Retry
              </Button>
            </AlertDescription>
          </Alert>
        ) : query.data.items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-6 text-center">
            <CalendarRange className="size-8 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm text-muted-foreground">
              No batches yet. Add the first run of this course to start taking enrollments.
            </p>
          </div>
        ) : (
          <ul className="divide-y rounded-xl border">
            {query.data.items.map((batch) => (
              <li key={batch.id}>
                <Link
                  to={`/batches/${batch.id}`}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 p-3 transition-colors hover:bg-muted/50"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{batch.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {modeLabel(batch.mode)} &middot; {formatDateRange(batch.startDate, batch.endDate)}
                    </p>
                  </div>
                  <span className="text-sm tabular-nums text-muted-foreground">
                    {seatsLabel(batch.enrolledCount, batch.capacity)}
                  </span>
                  <BatchStatusBadge status={batch.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      <BatchFormSheet
        batch={null}
        lockedCourse={{ id: course.id, title: course.title }}
        open={addOpen}
        onOpenChange={setAddOpen}
      />
    </Card>
  );
}
