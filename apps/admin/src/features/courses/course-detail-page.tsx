import { useState } from "react";
import type { ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Eye,
  EyeOff,
  Pencil,
  SearchX,
  Star,
  Trash2,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CourseBatchesCard } from "@/features/batches/course-batches-card";
import { ConfirmDeleteDialog, describeError } from "@/features/catalog/catalog-shared";
import { formatDate } from "@/features/users/user-utils";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { CourseActionDialog } from "./course-actions";
import type { CourseActionKey } from "./course-actions";
import { CourseFormSheet } from "./course-form-sheet";
import { CourseStatusBadge } from "./course-status-badge";
import { CourseThumbnail } from "./course-thumbnail";
import { formatDuration, formatFee, languageLabel, levelLabel } from "./course-utils";
import { deleteCourse, fetchCourse } from "./courses-api";

function InfoItem({ label, value, className }: { label: string; value: ReactNode; className?: string }) {
  return (
    <div className={cn("space-y-0.5", className)}>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="text-sm">{value}</dd>
    </div>
  );
}

function InfoCard({ title, className, children }: { title: string; className?: string; children: ReactNode }) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-4 sm:grid-cols-2">{children}</dl>
      </CardContent>
    </Card>
  );
}

function DetailSkeleton() {
  return (
    <div role="status" aria-label="Loading course" className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-80" />
        <Skeleton className="h-4 w-48" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-40 rounded-xl lg:col-span-2" />
      </div>
    </div>
  );
}

export function CourseDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [editOpen, setEditOpen] = useState(false);
  const [action, setAction] = useState<CourseActionKey | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const query = useQuery({ queryKey: ["course", id], queryFn: () => fetchCourse(id), enabled: id !== "" });
  const course = query.data;

  const deleteMutation = useMutation({
    mutationFn: () => deleteCourse(id),
    onSuccess: async () => {
      toast.success("Course deleted");
      await queryClient.invalidateQueries({ queryKey: ["courses"] });
      queryClient.removeQueries({ queryKey: ["course", id] });
      void navigate("/courses", { replace: true });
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
          <p className="font-medium">This course could not be found</p>
          <p className="text-sm text-muted-foreground">The link may be wrong, or the course may have been deleted.</p>
        </div>
        <Link to="/courses" className={buttonVariants({ variant: "outline", size: "sm" })}>
          Back to courses
        </Link>
      </div>
    );
  } else if (query.isError && !course) {
    content = (
      <Alert variant="destructive">
        <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
          <span>Could not load this course. Please try again.</span>
          <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
            Retry
          </Button>
        </AlertDescription>
      </Alert>
    );
  } else if (!course) {
    content = <DetailSkeleton />;
  } else {
    const archived = course.status === "ARCHIVED";
    const canDelete = course.status === "DRAFT" && course.batchCount === 0;

    content = (
      <div className="animate-in fade-in-0 space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">{course.title}</h1>
              <CourseStatusBadge status={course.status} />
              {course.isFeatured && (
                <Badge variant="outline">
                  <Star className="fill-gold text-gold" aria-hidden="true" />
                  Featured
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              {course.category.name} &middot; <span className="font-mono">/{course.slug}</span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {!archived && (
              <Button variant="outline" onClick={() => setEditOpen(true)}>
                <Pencil aria-hidden="true" />
                Edit
              </Button>
            )}
            {course.status === "DRAFT" && (
              <Button onClick={() => setAction("publish")}>
                <Eye aria-hidden="true" />
                Publish
              </Button>
            )}
            {course.status === "PUBLISHED" && (
              <Button variant="outline" onClick={() => setAction("unpublish")}>
                <EyeOff aria-hidden="true" />
                Unpublish
              </Button>
            )}
            {archived ? (
              <Button variant="outline" onClick={() => setAction("restore")}>
                <ArchiveRestore aria-hidden="true" />
                Restore
              </Button>
            ) : (
              <Button variant="outline" onClick={() => setAction("archive")}>
                <Archive aria-hidden="true" />
                Archive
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

        {archived && (
          <Alert>
            <AlertDescription>
              This course is archived. It is hidden from students and cannot be edited until you restore it.
            </AlertDescription>
          </Alert>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <CourseThumbnail url={course.thumbnailUrl} title={course.title} className="aspect-[21/9] max-h-72 w-full lg:col-span-2" />
          <InfoCard title="Overview">
            <InfoItem label="Level" value={levelLabel(course.level)} />
            <InfoItem label="Language" value={languageLabel(course.language)} />
            <InfoItem label="Duration" value={formatDuration(course.durationValue, course.durationUnit)} />
            <InfoItem label="Fee" value={formatFee(course.feePaise)} />
            <InfoItem label="Batches" value={course.batchCount} />
          </InfoCard>

          <InfoCard title="Publishing">
            <InfoItem label="Status" value={<CourseStatusBadge status={course.status} />} />
            <InfoItem label="First published" value={course.publishedAt ? formatDate(course.publishedAt) : "Not yet"} />
            <InfoItem label="Created" value={formatDate(course.createdAt)} />
            <InfoItem label="Last updated" value={formatDate(course.updatedAt)} />
          </InfoCard>

          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>About this course</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {!course.shortDescription && !course.description ? (
                <p className="text-sm text-muted-foreground">
                  No description yet. Add one before publishing so students know what the course covers.
                </p>
              ) : (
                <>
                  {course.shortDescription && <p className="font-medium">{course.shortDescription}</p>}
                  {course.description && (
                    <p className="whitespace-pre-line text-sm text-muted-foreground">{course.description}</p>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>

        <CourseBatchesCard course={course} />
        <CourseFormSheet course={course} open={editOpen} onOpenChange={setEditOpen} />
        <CourseActionDialog course={course} action={action} onClose={() => setAction(null)} />
        <ConfirmDeleteDialog
          open={deleteOpen}
          onOpenChange={(open) => {
            setDeleteOpen(open);
            if (!open) deleteMutation.reset();
          }}
          title={`Delete ${course.title}?`}
          description="This permanently removes the draft course. Courses that were published should be archived instead."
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
        to="/courses"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Courses
      </Link>
      {content}
    </div>
  );
}
