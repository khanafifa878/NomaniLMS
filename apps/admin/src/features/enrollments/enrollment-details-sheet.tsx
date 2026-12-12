import { useState } from "react";
import type { ReactNode } from "react";
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { LoaderCircle, Pencil } from "lucide-react";
import { Link } from "react-router";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { BatchStatusBadge } from "@/features/batches/batch-status-badge";
import { formatDateRange, modeLabel } from "@/features/batches/batch-utils";
import { describeError, sideSheetClassName } from "@/features/catalog/catalog-shared";
import { formatFee, paiseToRupees, rupeesToPaise } from "@/features/courses/course-utils";
import { formatDateTime } from "@/features/users/user-utils";
import { EnrollmentActionDialog } from "./enrollment-actions";
import type { EnrollmentActionKey } from "./enrollment-actions";
import { EnrollmentStatusBadge } from "./enrollment-status-badge";
import { FEE_PATTERN } from "./enrollment-utils";
import { fetchEnrollment, updateEnrollment } from "./enrollments-api";
import type { Enrollment } from "./types";
import { useRefreshEnrollments } from "./use-refresh-enrollments";

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-0.5">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        {action}
      </div>
      <div className="rounded-xl border p-4">{children}</div>
    </section>
  );
}

function DiscountEditor({ enrollment, onDone }: { enrollment: Enrollment; onDone: () => void }) {
  const refresh = useRefreshEnrollments();
  const [discount, setDiscount] = useState(
    enrollment.discountPaise > 0 ? paiseToRupees(enrollment.discountPaise) : "",
  );
  const [reason, setReason] = useState(enrollment.discountReason ?? "");
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (payload: unknown) => updateEnrollment(enrollment.id, payload),
    onSuccess: async () => {
      toast.success("Discount saved");
      await refresh();
      onDone();
    },
    onError: (failure) => setError(describeError(failure)),
  });

  const save = () => {
    const text = discount.trim();
    if (text !== "" && !FEE_PATTERN.test(text)) {
      setError("Enter an amount such as 200 or 200.50");
      return;
    }
    const paise = text === "" ? 0 : rupeesToPaise(text);
    if (paise > enrollment.feeAmountPaise) {
      setError("The discount cannot be more than the fee");
      return;
    }
    setError(null);
    mutation.mutate({ discountPaise: paise, discountReason: paise > 0 && reason.trim() ? reason.trim() : null });
  };

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="edit-discount">Discount (rupees)</Label>
        <Input
          id="edit-discount"
          inputMode="decimal"
          autoComplete="off"
          value={discount}
          onChange={(event) => setDiscount(event.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="edit-discount-reason">
          Reason <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Input
          id="edit-discount-reason"
          autoComplete="off"
          maxLength={300}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex gap-2">
        <Button size="sm" onClick={save} disabled={mutation.isPending}>
          {mutation.isPending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
          Save discount
        </Button>
        <Button size="sm" variant="outline" onClick={onDone} disabled={mutation.isPending}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

function DetailsPanel({ enrollment, onClose }: { enrollment: Enrollment; onClose: () => void }) {
  const [action, setAction] = useState<EnrollmentActionKey | null>(null);
  const [editingDiscount, setEditingDiscount] = useState(false);
  const live = enrollment.status === "PENDING" || enrollment.status === "ACTIVE";
  const { student, batch } = enrollment;

  return (
    <>
      <SheetHeader>
        <div className="flex flex-wrap items-center gap-2">
          <SheetTitle>{student.name}</SheetTitle>
          <EnrollmentStatusBadge status={enrollment.status} />
        </div>
        <SheetDescription>
          {batch.name} &middot; {batch.course.title}
        </SheetDescription>
      </SheetHeader>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 pb-4">
        {enrollment.status === "PENDING" && (
          <Alert>
            <AlertDescription>
              A seat is held for this student. Confirm the enrollment once the fee is received.
            </AlertDescription>
          </Alert>
        )}
        {enrollment.status === "CANCELLED" && (
          <Alert variant="destructive">
            <AlertDescription>
              This enrollment was cancelled{enrollment.cancelledAt ? ` on ${formatDateTime(enrollment.cancelledAt)}` : ""}
              {enrollment.cancelReason ? `: ${enrollment.cancelReason}` : "."} The student can be enrolled again.
            </AlertDescription>
          </Alert>
        )}

        <Section title="Student">
          <dl className="grid gap-3 sm:grid-cols-2">
            <InfoRow label="Name">
              <Link to={`/students/${student.userId}`} className="font-medium hover:underline">
                {student.name}
              </Link>
            </InfoRow>
            <InfoRow label="Student code">
              <span className="font-mono">{student.studentCode}</span>
            </InfoRow>
            <InfoRow label="Email">{student.email ?? "Not set"}</InfoRow>
            <InfoRow label="Phone">{student.phone ?? "Not set"}</InfoRow>
          </dl>
        </Section>

        <Section title="Batch">
          <dl className="grid gap-3 sm:grid-cols-2">
            <InfoRow label="Batch">
              <Link to={`/batches/${batch.id}`} className="font-medium hover:underline">
                {batch.name}
              </Link>
            </InfoRow>
            <InfoRow label="Code">
              <span className="font-mono">{batch.code}</span>
            </InfoRow>
            <InfoRow label="Course">
              <Link to={`/courses/${batch.course.id}`} className="hover:underline">
                {batch.course.title}
              </Link>
            </InfoRow>
            <InfoRow label="Mode">{modeLabel(batch.mode)}</InfoRow>
            <InfoRow label="Dates">{formatDateRange(batch.startDate, batch.endDate)}</InfoRow>
            <InfoRow label="Batch status">
              <BatchStatusBadge status={batch.status} />
            </InfoRow>
          </dl>
        </Section>

        <Section
          title="Fee"
          action={
            live && !editingDiscount ? (
              <Button size="sm" variant="ghost" onClick={() => setEditingDiscount(true)}>
                <Pencil aria-hidden="true" />
                Edit discount
              </Button>
            ) : undefined
          }
        >
          {editingDiscount ? (
            <DiscountEditor enrollment={enrollment} onDone={() => setEditingDiscount(false)} />
          ) : (
            <dl className="grid gap-3 sm:grid-cols-2">
              <InfoRow label="Fee when enrolled">{formatFee(enrollment.feeAmountPaise)}</InfoRow>
              <InfoRow label="Discount">
                {enrollment.discountPaise > 0 ? `\u2212${formatFee(enrollment.discountPaise)}` : "None"}
              </InfoRow>
              {enrollment.discountReason && <InfoRow label="Discount reason">{enrollment.discountReason}</InfoRow>}
              <InfoRow label="Payable">
                <span className="text-base font-semibold tabular-nums">{formatFee(enrollment.netPaise)}</span>
              </InfoRow>
            </dl>
          )}
        </Section>

        <Section title="Timeline">
          <dl className="grid gap-3 sm:grid-cols-2">
            <InfoRow label="Enrolled on">{formatDateTime(enrollment.enrolledAt)}</InfoRow>
            {enrollment.completedAt && <InfoRow label="Completed on">{formatDateTime(enrollment.completedAt)}</InfoRow>}
            {enrollment.cancelledAt && <InfoRow label="Cancelled on">{formatDateTime(enrollment.cancelledAt)}</InfoRow>}
          </dl>
        </Section>
      </div>

      <SheetFooter className="border-t sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onClose}>
          Close
        </Button>
        {live && (
          <Button type="button" variant="outline" onClick={() => setAction("cancel")}>
            Cancel enrollment
          </Button>
        )}
        {enrollment.status === "PENDING" && (
          <Button type="button" onClick={() => setAction("confirm")}>
            Confirm enrollment
          </Button>
        )}
        {enrollment.status === "ACTIVE" && (
          <Button type="button" onClick={() => setAction("complete")}>
            Mark completed
          </Button>
        )}
      </SheetFooter>

      <EnrollmentActionDialog enrollment={enrollment} action={action} onClose={() => setAction(null)} />
    </>
  );
}

interface EnrollmentDetailsSheetProps {
  enrollmentId: string | null;
  onClose: () => void;
}

export function EnrollmentDetailsSheet({ enrollmentId, onClose }: EnrollmentDetailsSheetProps) {
  const query = useQuery({
    queryKey: ["enrollment", enrollmentId],
    queryFn: () => fetchEnrollment(enrollmentId ?? ""),
    enabled: enrollmentId !== null,
    placeholderData: keepPreviousData,
  });

  return (
    <Sheet open={enrollmentId !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className={sideSheetClassName}>
        {query.data ? (
          <DetailsPanel key={query.data.updatedAt} enrollment={query.data} onClose={onClose} />
        ) : query.isError ? (
          <>
            <SheetHeader>
              <SheetTitle>Enrollment</SheetTitle>
              <SheetDescription>Could not load this enrollment.</SheetDescription>
            </SheetHeader>
            <div className="px-4">
              <Button variant="outline" onClick={() => void query.refetch()}>
                Retry
              </Button>
            </div>
          </>
        ) : (
          <>
            <SheetHeader>
              <SheetTitle>Enrollment</SheetTitle>
              <SheetDescription>Loading...</SheetDescription>
            </SheetHeader>
            <div role="status" aria-label="Loading enrollment" className="space-y-3 px-4">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
