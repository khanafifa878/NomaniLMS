import { useState } from "react";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BookOpen,
  CalendarRange,
  ClipboardCheck,
  GraduationCap,
  Hourglass,
  Plus,
  Ticket,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link } from "react-router";
import { PageHeader } from "@/components/page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { modeLabel, seatsLabel } from "@/features/batches/batch-utils";
import { formatFee } from "@/features/courses/course-utils";
import { EnrollStudentSheet } from "@/features/enrollments/enroll-student-sheet";
import { EnrollmentDetailsSheet } from "@/features/enrollments/enrollment-details-sheet";
import { formatCalendarDate } from "@/features/users/user-utils";
import { useAuth } from "@/features/auth/auth-context";
import { cn } from "@/lib/utils";
import { fetchDashboard } from "./dashboard-api";
import type { DashboardData } from "./dashboard-api";

interface StatProps {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  to?: string;
}

function Stat({ icon: Icon, label, value, hint, to }: StatProps) {
  const body = (
    <CardContent className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
      </div>
      <p className="text-3xl font-semibold tabular-nums">{value}</p>
      {hint && <div className="text-xs text-muted-foreground">{hint}</div>}
    </CardContent>
  );

  return (
    <Card className={cn(to && "transition-colors hover:bg-muted/40")}>
      {to ? (
        <Link
          to={to}
          className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {body}
        </Link>
      ) : (
        body
      )}
    </Card>
  );
}

function waitingFor(iso: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours} h`;
  return `${Math.round(hours / 24)} days`;
}

function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Loading dashboard" className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-32 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-32 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    </div>
  );
}

function SeatsHint({ seats }: { seats: DashboardData["seats"] }) {
  if (seats.capacity === 0) return <span>Running batches have no seat limit yet</span>;
  const percent = Math.min(100, Math.round((seats.taken / seats.capacity) * 100));

  return (
    <div className="space-y-1.5">
      <div
        role="progressbar"
        aria-label="Seats filled"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-2 overflow-hidden rounded-full bg-muted"
      >
        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${percent}%` }} />
      </div>
      <span>{percent}% of the seats in running batches with a seat limit</span>
    </div>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // The numbers change as people work, so they are fetched again every time this page opens.
  const query = useQuery({ queryKey: ["dashboard"], queryFn: fetchDashboard, staleTime: 0 });
  const data = query.data;

  return (
    <div className="space-y-6">
      <PageHeader title={`Assalamu alaikum, ${user?.firstName ?? ""}`} description="Here is where the institute stands.">
        <Link to="/enrollments" className={buttonVariants({ variant: "outline" })}>
          All enrollments
        </Link>
        <Button onClick={() => setEnrollOpen(true)}>
          <Plus aria-hidden="true" />
          Enroll student
        </Button>
      </PageHeader>

      {query.isPending ? (
        <DashboardSkeleton />
      ) : query.isError || !data ? (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>Could not load the dashboard. Please try again.</span>
            <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : (
        <div className="animate-in fade-in-0 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat
              icon={GraduationCap}
              label="Students"
              value={data.people.students}
              hint={data.people.suspended > 0 ? `${data.people.suspended} suspended accounts` : "Registered student accounts"}
              to="/students"
            />
            <Stat icon={Users} label="Teachers" value={data.people.teachers} hint="Teacher accounts" to="/teachers" />
            <Stat
              icon={ClipboardCheck}
              label="Active enrollments"
              value={data.enrollments.active}
              hint={`${data.enrollments.completed} completed`}
              to="/enrollments"
            />
            <Stat
              icon={Hourglass}
              label="Waiting for the fee"
              value={data.enrollments.pending}
              hint={
                data.enrollments.pending > 0
                  ? `${formatFee(data.pendingAmountPaise)} to be received`
                  : "Nothing is waiting"
              }
              to="/enrollments"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Stat
              icon={BookOpen}
              label="Published courses"
              value={data.courses.published}
              hint={`${data.courses.draft} drafts, ${data.courses.archived} archived`}
              to="/courses"
            />
            <Stat
              icon={CalendarRange}
              label="Batches open for enrollment"
              value={data.batches.openForEnrollment}
              hint={`${data.batches.upcoming} upcoming, ${data.batches.ongoing} ongoing`}
              to="/batches"
            />
            <Stat
              icon={Ticket}
              label="Seats filled"
              value={data.seats.capacity > 0 ? `${data.seats.taken} / ${data.seats.capacity}` : "No limit"}
              hint={<SeatsHint seats={data.seats} />}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Waiting for the fee</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.pendingQueue.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    Nothing is waiting. New enrollment requests appear here until the fee is received.
                  </p>
                ) : (
                  <ul className="divide-y rounded-xl border">
                    {data.pendingQueue.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedId(item.id)}
                          className="flex w-full items-center gap-3 p-3 text-left transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium">{item.studentName}</span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {item.batchName} &middot; {item.courseTitle}
                            </span>
                          </span>
                          <span className="text-right">
                            <span className="block text-sm font-medium tabular-nums">{formatFee(item.netPaise)}</span>
                            <span className="block text-xs text-muted-foreground">
                              waiting {waitingFor(item.enrolledAt)}
                            </span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {data.enrollments.pending > data.pendingQueue.length && (
                  <Link to="/enrollments" className="block text-sm font-medium hover:underline">
                    See all {data.enrollments.pending} pending enrollments
                  </Link>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Upcoming batches</CardTitle>
              </CardHeader>
              <CardContent>
                {data.upcomingBatches.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">
                    No upcoming batches. Add a batch to a published course to start taking enrollments.
                  </p>
                ) : (
                  <ul className="divide-y rounded-xl border">
                    {data.upcomingBatches.map((batch) => (
                      <li key={batch.id}>
                        <Link
                          to={`/batches/${batch.id}`}
                          className="flex items-center gap-3 p-3 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium">{batch.name}</span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {batch.courseTitle} &middot; {modeLabel(batch.mode)} &middot; starts{" "}
                              {formatCalendarDate(batch.startDate)}
                            </span>
                          </span>
                          <span className="text-sm tabular-nums text-muted-foreground">
                            {seatsLabel(batch.enrolledCount, batch.capacity)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      <EnrollStudentSheet open={enrollOpen} onOpenChange={setEnrollOpen} />
      <EnrollmentDetailsSheet enrollmentId={selectedId} onClose={() => setSelectedId(null)} />
    </div>
  );
}
