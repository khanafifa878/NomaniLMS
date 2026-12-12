import { useState } from "react";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, KeyRound, Pencil, SearchX, ShieldAlert, ShieldCheck } from "lucide-react";
import { Link, useParams } from "react-router";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { ManagedRole, UserDetail } from "./types";
import { EditUserSheet } from "./edit-user-sheet";
import { ResetPasswordDialog, StatusDialog } from "./user-actions";
import { fetchUser } from "./user-detail-api";
import { StudentEnrollmentsCard } from "@/features/enrollments/student-enrollments-card";
import { UserStatusBadge } from "./user-status-badge";
import {
  formatCalendarDate,
  formatDate,
  formatDateTime,
  fullNameOf,
  initialsOf,
} from "./user-utils";

const roleConfig = {
  STUDENT: { title: "Students", base: "/students", noun: "student" },
  TEACHER: { title: "Teachers", base: "/teachers", noun: "teacher" },
} as const;

type RoleConfig = (typeof roleConfig)[ManagedRole];

const GENDER_LABELS = { MALE: "Male", FEMALE: "Female", OTHER: "Other" } as const;

function InfoItem({
  label,
  value,
  className,
}: {
  label: string;
  value: string | null | undefined;
  className?: string;
}) {
  return (
    <div className={cn("space-y-0.5", className)}>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className={cn("text-sm", !value && "text-muted-foreground")}>{value || "Not set"}</dd>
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

function StudentDetails({ user }: { user: UserDetail }) {
  const profile = user.studentProfile;
  if (!profile) return null;
  const address = [profile.addressLine, profile.city, profile.state, profile.postalCode]
    .filter(Boolean)
    .join(", ");

  return (
    <InfoCard title="Student details" className="lg:col-span-2">
      <InfoItem label="Student code" value={profile.studentCode} />
      <InfoItem label="Date of birth" value={profile.dateOfBirth ? formatCalendarDate(profile.dateOfBirth) : null} />
      <InfoItem label="Gender" value={profile.gender ? GENDER_LABELS[profile.gender] : null} />
      <InfoItem label="Guardian" value={profile.guardianName} />
      <InfoItem label="Guardian phone" value={profile.guardianPhone} />
      <InfoItem label="Address" value={address} />
    </InfoCard>
  );
}

function TeacherDetails({ user }: { user: UserDetail }) {
  const profile = user.teacherProfile;
  if (!profile) return null;
  const years = profile.experienceYears;

  return (
    <InfoCard title="Teacher details" className="lg:col-span-2">
      <InfoItem label="Employee code" value={profile.employeeCode} />
      <InfoItem label="Qualification" value={profile.qualification} />
      <InfoItem label="Specialization" value={profile.specialization} />
      <InfoItem
        label="Experience"
        value={years === null ? null : `${years} ${years === 1 ? "year" : "years"}`}
      />
      <InfoItem label="Joined on" value={profile.joinedOn ? formatCalendarDate(profile.joinedOn) : null} />
      <InfoItem label="Bio" value={profile.bio} className="sm:col-span-2" />
    </InfoCard>
  );
}

function DetailSkeleton() {
  return (
    <div role="status" aria-label="Loading profile" className="space-y-6">
      <div className="flex items-center gap-4">
        <Skeleton className="size-14 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-40" />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-56 rounded-xl lg:col-span-2" />
      </div>
    </div>
  );
}

function BackLink({ config }: { config: RoleConfig }) {
  return (
    <Link
      to={config.base}
      className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      {config.title}
    </Link>
  );
}

function NotFoundState({ config }: { config: RoleConfig }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed bg-card px-6 py-14 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-muted">
        <SearchX className="size-6 text-muted-foreground" aria-hidden="true" />
      </div>
      <div className="space-y-1">
        <p className="font-medium">This {config.noun} could not be found</p>
        <p className="text-sm text-muted-foreground">
          The link may be wrong, or the account may have been removed.
        </p>
      </div>
      <Link to={config.base} className={buttonVariants({ variant: "outline", size: "sm" })}>
        Back to {config.title.toLowerCase()}
      </Link>
    </div>
  );
}

export function UserDetailPage({ role }: { role: ManagedRole }) {
  const config = roleConfig[role];
  const { id = "" } = useParams();
  const [statusOpen, setStatusOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  const query = useQuery({
    queryKey: ["user", id],
    queryFn: () => fetchUser(id),
    enabled: id !== "",
  });

  const user = query.data;
  const notFound =
    (query.error instanceof ApiError &&
      (query.error.code === "NOT_FOUND" || query.error.code === "VALIDATION_ERROR")) ||
    (user !== undefined && user.role !== role);

  let content: ReactNode;

  if (notFound) {
    content = <NotFoundState config={config} />;
  } else if (query.isPending || !user) {
    content = query.isError ? (
      <Alert variant="destructive">
        <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
          <span>Could not load this {config.noun}. Please try again.</span>
          <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
            Retry
          </Button>
        </AlertDescription>
      </Alert>
    ) : (
      <DetailSkeleton />
    );
  } else {
    const suspended = user.status === "SUSPENDED";
    const code = user.studentProfile?.studentCode ?? user.teacherProfile?.employeeCode ?? "";

    content = (
      <div className="animate-in fade-in-0 space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar className="size-14">
              <AvatarFallback className="text-base">{initialsOf(user)}</AvatarFallback>
            </Avatar>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight">{fullNameOf(user)}</h1>
                <UserStatusBadge status={user.status} />
              </div>
              <p className="text-sm text-muted-foreground">
                <span className="font-mono">{code}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setEditOpen(true)}>
              <Pencil aria-hidden="true" />
              Edit
            </Button>
            <Button variant="outline" onClick={() => setResetOpen(true)}>
              <KeyRound aria-hidden="true" />
              Reset password
            </Button>
            <Button variant={suspended ? "default" : "outline"} onClick={() => setStatusOpen(true)}>
              {suspended ? <ShieldCheck aria-hidden="true" /> : <ShieldAlert aria-hidden="true" />}
              {suspended ? "Reactivate" : "Suspend"}
            </Button>
          </div>
        </div>

        {suspended && (
          <Alert variant="destructive">
            <AlertDescription>
              This account is suspended. The user is signed out and cannot sign in until it is
              reactivated.
            </AlertDescription>
          </Alert>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <InfoCard title="Contact">
            <InfoItem label="Email" value={user.email} />
            <InfoItem label="Phone" value={user.phone} />
          </InfoCard>

          <InfoCard title="Account">
            <InfoItem label="Status" value={suspended ? "Suspended" : user.status === "ACTIVE" ? "Active" : "Pending"} />
            <InfoItem label="Last sign-in" value={user.lastLoginAt ? formatDateTime(user.lastLoginAt) : "Never"} />
            <InfoItem label="Joined" value={formatDate(user.createdAt)} />
            <InfoItem
              label="Password"
              value={user.mustChangePassword ? "Temporary, change pending" : "Set by the user"}
            />
          </InfoCard>

          {role === "STUDENT" ? <StudentDetails user={user} /> : <TeacherDetails user={user} />}
          {role === "STUDENT" && user.studentProfile && (
            <StudentEnrollmentsCard
              studentId={user.studentProfile.id}
              studentName={fullNameOf(user)}
              suspended={user.status === "SUSPENDED"}
            />
          )}
        </div>

        <StatusDialog user={user} open={statusOpen} onOpenChange={setStatusOpen} />
        <ResetPasswordDialog user={user} open={resetOpen} onOpenChange={setResetOpen} />
        <EditUserSheet role={role} user={user} open={editOpen} onOpenChange={setEditOpen} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <BackLink config={config} />
      {content}
    </div>
  );
}
