import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ClipboardList, Plus } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EnrollStudentSheet } from "./enroll-student-sheet";
import { EnrollmentDetailsSheet } from "./enrollment-details-sheet";
import { EnrollmentListItem } from "./enrollment-list-item";
import { fetchEnrollments } from "./enrollments-api";

interface StudentEnrollmentsCardProps {
  studentId: string;
  studentName: string;
  suspended: boolean;
}

export function StudentEnrollmentsCard({ studentId, studentName, suspended }: StudentEnrollmentsCardProps) {
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["enrollments", { panel: "student", studentId }],
    queryFn: () =>
      fetchEnrollments({ search: "", status: "", batchId: "", studentId, page: 1, pageSize: 100 }),
  });

  return (
    <Card className="lg:col-span-2">
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle>Enrollments</CardTitle>
        <Button
          size="sm"
          onClick={() => setEnrollOpen(true)}
          disabled={suspended}
          title={suspended ? "Reactivate the account to enroll this student" : undefined}
        >
          <Plus aria-hidden="true" />
          Enroll in batch
        </Button>
      </CardHeader>
      <CardContent>
        {query.isPending ? (
          <div role="status" aria-label="Loading enrollments" className="space-y-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : query.isError ? (
          <Alert variant="destructive">
            <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
              <span>Could not load the enrollments. Please try again.</span>
              <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
                Retry
              </Button>
            </AlertDescription>
          </Alert>
        ) : query.data.items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-6 text-center">
            <ClipboardList className="size-8 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm text-muted-foreground">Not enrolled in any batch yet.</p>
          </div>
        ) : (
          <ul className="divide-y rounded-xl border">
            {query.data.items.map((enrollment) => (
              <EnrollmentListItem
                key={enrollment.id}
                title={enrollment.batch.name}
                subtitle={enrollment.batch.course.title}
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
        lockedStudent={{ id: studentId, name: studentName }}
      />
      <EnrollmentDetailsSheet enrollmentId={selectedId} onClose={() => setSelectedId(null)} />
    </Card>
  );
}
