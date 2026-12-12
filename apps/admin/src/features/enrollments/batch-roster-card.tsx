import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, Users } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { Batch } from "@/features/batches/types";
import { EnrollStudentSheet } from "./enroll-student-sheet";
import { EnrollmentDetailsSheet } from "./enrollment-details-sheet";
import { EnrollmentListItem } from "./enrollment-list-item";
import { fetchEnrollments } from "./enrollments-api";

export function BatchRosterCard({ batch }: { batch: Batch }) {
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["enrollments", { panel: "batch", batchId: batch.id }],
    queryFn: () =>
      fetchEnrollments({ search: "", status: "", batchId: batch.id, studentId: "", page: 1, pageSize: 100 }),
  });

  const running = batch.status === "UPCOMING" || batch.status === "ONGOING";
  const full = batch.capacity !== null && batch.enrolledCount >= batch.capacity;
  const hint = !running
    ? "This batch is not running"
    : !batch.enrollmentOpen
      ? "Enrollment is closed"
      : batch.course.status !== "PUBLISHED"
        ? "The course is not published"
        : full
          ? "The batch is full"
          : undefined;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle>Students</CardTitle>
        <Button size="sm" onClick={() => setEnrollOpen(true)} disabled={hint !== undefined} title={hint}>
          <Plus aria-hidden="true" />
          Enroll student
        </Button>
      </CardHeader>
      <CardContent>
        {query.isPending ? (
          <div role="status" aria-label="Loading students" className="space-y-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : query.isError ? (
          <Alert variant="destructive">
            <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
              <span>Could not load the students. Please try again.</span>
              <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
                Retry
              </Button>
            </AlertDescription>
          </Alert>
        ) : query.data.items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-6 text-center">
            <Users className="size-8 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm text-muted-foreground">
              No students yet. {hint ? `${hint}.` : "Enroll the first student to fill this batch."}
            </p>
          </div>
        ) : (
          <ul className="divide-y rounded-xl border">
            {query.data.items.map((enrollment) => (
              <EnrollmentListItem
                key={enrollment.id}
                title={enrollment.student.name}
                subtitle={enrollment.student.studentCode}
                enrollment={enrollment}
                onOpen={() => setSelectedId(enrollment.id)}
              />
            ))}
          </ul>
        )}
      </CardContent>

      <EnrollStudentSheet
        open={enrollOpen}
        onOpenChange={setEnrollOpen}
        lockedBatch={{ id: batch.id, name: batch.name }}
      />
      <EnrollmentDetailsSheet enrollmentId={selectedId} onClose={() => setSelectedId(null)} />
    </Card>
  );
}
