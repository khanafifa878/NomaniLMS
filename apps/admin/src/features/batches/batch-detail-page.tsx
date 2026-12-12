import { useState } from "react";
import type { ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Ban,
  CircleCheck,
  DoorClosed,
  DoorOpen,
  Pencil,
  Play,
  RotateCcw,
  SearchX,
  Trash2,
  UserPlus,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDeleteDialog, describeError } from "@/features/catalog/catalog-shared";
import { formatFee } from "@/features/courses/course-utils";
import { formatDate } from "@/features/users/user-utils";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { BatchActionDialog } from "./batch-actions";
import type { BatchActionKey } from "./batch-actions";
import { BatchFormSheet } from "./batch-form-sheet";
import { BatchRosterCard } from "@/features/enrollments/batch-roster-card";
import { BatchStatusBadge } from "./batch-status-badge";
import { BatchTeachersSheet } from "./batch-teachers-sheet";
import { formatDateRange, modeLabel, seatsLabel } from "./batch-utils";
import { deleteBatch, fetchBatch, setBatchEnrollment } from "./batches-api";

function InfoItem({ label, value, className }: { label: string; value: ReactNode; className?: string }) {
  return (
    <div className={cn("space-y-0.5", className)}>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="text-sm">{value}</dd>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div role="status" aria-label="Loading batch" className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-80" />
        <Skeleton className="h-4 w-48" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-56 rounded-xl" />
        <Skeleton className="h-56 rounded-xl" />
        <Skeleton className="h-40 rounded-xl lg:col-span-2" />
      </div>
    </div>
  );
}

export function BatchDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [editOpen, setEditOpen] = useState(false);
  const [teachersOpen, setTeachersOpen] = useState(false);
  const [action, setAction] = useState<BatchActionKey | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const query = useQuery({ queryKey: ["batch", id], queryFn: () => fetchBatch(id), enabled: id !== "" });
  const batch = query.data;

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["batch", id] }),
      queryClient.invalidateQueries({ queryKey: ["batches"] }),
    ]);

  const enrollmentMutation = useMutation({
    mutationFn: (open: boolean) => setBatchEnrollment(id, open),
    onSuccess: async (updated) => {
      toast.success(updated.enrollmentOpen ? "Enrollment opened" : "Enrollment closed");
      await refresh();
    },
    onError: (error) => toast.error(describeError(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteBatch(id),
    onSuccess: async () => {
      toast.success("Batch deleted");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["batches"] }),
        queryClient.invalidateQueries({ queryKey: ["courses"] }),
        queryClient.invalidateQueries({ queryKey: ["course"] }),
      ]);
      queryClient.removeQueries({ queryKey: ["batch", id] });
      void navigate("/batches", { replace: true });
    },
  });

  const notFound =
    query.error instanceof ApiError &&
    (query.error.code === "NOT_FOUND" || query.error.code === "VALIDATION_ERROR");

  let content: ReactNode;

  if (notFound) {
    content = (
      <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed bg-card px-6 py-14 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-muted">
          <SearchX className="size-6 text-muted-foreground" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <p className="font-medium">This batch could not be found</p>
          <p className="text-sm text-muted-foreground">The link may be wrong, or the batch may have been deleted.</p>
        </div>
        <Link to="/batches" className={buttonVariants({ variant: "outline", size: "sm" })}>
          Back to batches
        </Link>
      </div>
    );
  } else if (query.isError && !batch) {
    content = (
      <Alert variant="destructive">
        <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
          <span>Could not load this batch. Please try again.</span>
          <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
            Retry
          </Button>
        </AlertDescription>
      </Alert>
    );
  } else if (!batch) {
    content = <DetailSkeleton />;
  } else {
    const live = batch.status === "UPCOMING" || batch.status === "ONGOING";
    const canDelete = (batch.status === "UPCOMING" || batch.status === "CANCELLED") && batch.enrolledCount === 0;
    const customFee = batch.feePaiseOverride !== null;

    content = (
      <div className="animate-in fade-in-0 space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">{batch.name}</h1>
              <BatchStatusBadge status={batch.status} />
            </div>
            <p className="text-sm text-muted-foreground">
              <span className="font-mono">{batch.code}</span> &middot;{" "}
              <Link to={`/courses/${batch.course.id}`} className="hover:text-foreground hover:underline">
                {batch.course.title}
              </Link>
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {live && (
              <Button variant="outline" onClick={() => setEditOpen(true)}>
                <Pencil aria-hidden="true" />
                Edit
              </Button>
            )}
            {batch.status === "UPCOMING" && (
              <Button onClick={() => setAction("start")}>
                <Play aria-hidden="true" />
                Start
              </Button>
            )}
            {batch.status === "ONGOING" && (
              <Button onClick={() => setAction("complete")}>
                <CircleCheck aria-hidden="true" />
                Complete
              </Button>
            )}
            {live && (
              <Button variant="outline" onClick={() => setAction("cancel")}>
                <Ban aria-hidden="true" />
                Cancel batch
              </Button>
            )}
            {batch.status === "CANCELLED" && (
              <Button onClick={() => setAction("reopen")}>
                <RotateCcw aria-hidden="true" />
                Reopen
              </Button>
            )}
            {canDelete && (
              <Button variant="outline" onClick={() => setDeleteOpen(true)}>
                <Trash2 aria-hidden="true" />
                Delete
              </Button>
            )}
          </div>
        </div>

        {batch.status === "CANCELLED" && (
          <Alert variant="destructive">
            <AlertDescription>This batch is cancelled. Reopen it to edit it or take enrollments again.</AlertDescription>
          </Alert>
        )}
        {batch.status === "COMPLETED" && (
          <Alert>
            <AlertDescription>This batch is completed. It is kept for the record and cannot be edited.</AlertDescription>
          </Alert>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-4 sm:grid-cols-2">
                <InfoItem label="Mode" value={modeLabel(batch.mode)} />
                <InfoItem
                  label="Center"
                  value={batch.center ? `${batch.center.name} (${batch.center.code})` : "Online, no center"}
                />
                <InfoItem label="Dates" value={formatDateRange(batch.startDate, batch.endDate)} className="sm:col-span-2" />
                <InfoItem label="Seats" value={seatsLabel(batch.enrolledCount, batch.capacity)} />
                <InfoItem
                  label="Fee"
                  value={`${formatFee(batch.effectiveFeePaise)} (${customFee ? "custom" : "course fee"})`}
                />
                <InfoItem label="Created" value={formatDate(batch.createdAt)} />
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Enrollment</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2">
                <Badge variant={batch.enrollmentOpen ? "default" : "secondary"}>
                  {batch.enrollmentOpen ? "Open" : "Closed"}
                </Badge>
                <span className="text-sm text-muted-foreground">
                  {batch.enrollmentOpen
                    ? "Students can be enrolled in this batch."
                    : "No new students can be enrolled right now."}
                </span>
              </div>
              {live ? (
                <Button
                  variant="outline"
                  onClick={() => enrollmentMutation.mutate(!batch.enrollmentOpen)}
                  disabled={enrollmentMutation.isPending}
                >
                  {batch.enrollmentOpen ? <DoorClosed aria-hidden="true" /> : <DoorOpen aria-hidden="true" />}
                  {batch.enrollmentOpen ? "Close enrollment" : "Open enrollment"}
                </Button>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Enrollment is closed automatically for completed and cancelled batches.
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle>Teachers</CardTitle>
              <Button variant="outline" size="sm" onClick={() => setTeachersOpen(true)}>
                <UserPlus aria-hidden="true" />
                Manage teachers
              </Button>
            </CardHeader>
            <CardContent>
              {batch.teachers.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No teachers assigned yet. Use Manage teachers to choose who teaches this batch.
                </p>
              ) : (
                <ul className="divide-y rounded-xl border">
                  {batch.teachers.map((teacher) => (
                    <li key={teacher.id} className="flex items-center gap-3 p-3">
                      <Avatar className="size-9">
                        <AvatarFallback>
                          {teacher.name
                            .split(" ")
                            .map((part) => part.charAt(0))
                            .slice(0, 2)
                            .join("")
                            .toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{teacher.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          <span className="font-mono">{teacher.employeeCode}</span>
                          {teacher.specialization ? ` \u00b7 ${teacher.specialization}` : ""}
                        </p>
                      </div>
                      {teacher.isPrimary && <Badge>Primary</Badge>}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Schedule notes</CardTitle>
            </CardHeader>
            <CardContent>
              {batch.scheduleNotes ? (
                <p className="whitespace-pre-line text-sm text-muted-foreground">{batch.scheduleNotes}</p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No schedule notes yet. Add class days and timings from Edit.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <BatchRosterCard batch={batch} />
        <BatchFormSheet batch={batch} open={editOpen} onOpenChange={setEditOpen} />
        <BatchTeachersSheet batch={batch} open={teachersOpen} onOpenChange={setTeachersOpen} />
        <BatchActionDialog batch={batch} action={action} onClose={() => setAction(null)} />
        <ConfirmDeleteDialog
          open={deleteOpen}
          onOpenChange={(open) => {
            setDeleteOpen(open);
            if (!open) deleteMutation.reset();
          }}
          title={`Delete ${batch.name}?`}
          description="This permanently removes the batch. Batches that have enrollments should be cancelled instead."
          pending={deleteMutation.isPending}
          error={deleteMutation.isError ? describeError(deleteMutation.error) : null}
          onConfirm={() => deleteMutation.mutate()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        to="/batches"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Batches
      </Link>
      {content}
    </div>
  );
}
