import { useState } from "react";
import type { FormEvent } from "react";
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { LoaderCircle, Search } from "lucide-react";
import { toast } from "sonner";
import { NativeSelect } from "@/components/native-select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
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
import { formatDateRange } from "@/features/batches/batch-utils";
import { FormField, describeError, sideSheetClassName } from "@/features/catalog/catalog-shared";
import { formatFee, rupeesToPaise } from "@/features/courses/course-utils";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { FEE_PATTERN, seatsLeftLabel } from "./enrollment-utils";
import { createEnrollment, fetchBatchOptions, fetchStudentOptions } from "./enrollments-api";
import { useRefreshEnrollments } from "./use-refresh-enrollments";

type FieldKey = "studentId" | "batchId" | "discount" | "reason";
type FieldErrors = Partial<Record<FieldKey, string>>;

const STATUS_CHOICES = [
  { value: "ACTIVE", title: "Confirmed", text: "The fee has been received." },
  { value: "PENDING", title: "Pending", text: "Waiting for the fee. A seat is held." },
] as const;

interface PanelProps {
  lockedBatch: { id: string; name: string } | null;
  lockedStudent: { id: string; name: string } | null;
  onDone: () => void;
}

function EnrollPanel({ lockedBatch, lockedStudent, onDone }: PanelProps) {
  const refresh = useRefreshEnrollments();
  const [studentId, setStudentId] = useState(lockedStudent?.id ?? "");
  const [batchId, setBatchId] = useState(lockedBatch?.id ?? "");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"ACTIVE" | "PENDING">("ACTIVE");
  const [discount, setDiscount] = useState("");
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const debouncedSearch = useDebouncedValue(search.trim(), 300);

  const studentsQuery = useQuery({
    queryKey: ["student-options", debouncedSearch, batchId],
    queryFn: () => fetchStudentOptions(debouncedSearch, batchId),
    enabled: lockedStudent === null,
    placeholderData: keepPreviousData,
  });

  const batchesQuery = useQuery({
    queryKey: ["batch-options", studentId],
    queryFn: () => fetchBatchOptions(studentId),
    placeholderData: keepPreviousData,
  });

  const selectedBatch = batchesQuery.data?.find((option) => option.id === batchId) ?? null;
  const discountText = discount.trim();
  const discountValid = discountText === "" || FEE_PATTERN.test(discountText);
  const discountPaise = discountText !== "" && discountValid ? rupeesToPaise(discountText) : 0;
  const fee = selectedBatch?.effectiveFeePaise ?? 0;
  const payable = Math.max(0, fee - discountPaise);

  const mutation = useMutation({
    mutationFn: (payload: unknown) => createEnrollment(payload),
    onSuccess: async () => {
      toast.success(status === "ACTIVE" ? "Student enrolled" : "Enrollment saved as pending");
      await refresh();
      onDone();
    },
    onError: (error) => {
      if (!(error instanceof ApiError)) {
        setFormError(describeError(error));
        return;
      }
      const next: FieldErrors = {};
      const other: string[] = [];
      for (const detail of error.details ?? []) {
        const key =
          detail.path === "discountPaise" ? "discount" : detail.path === "discountReason" ? "reason" : detail.path;
        if (key === "studentId" || key === "batchId" || key === "discount" || key === "reason") {
          next[key] = detail.message;
        } else {
          other.push(detail.message);
        }
      }
      setErrors(next);
      if (other.length > 0) setFormError(other.join(" "));
      else setFormError(Object.keys(next).length > 0 ? null : error.message);
    },
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const next: FieldErrors = {};
    if (!studentId) next.studentId = "Choose a student";
    if (!batchId) next.batchId = "Choose a batch";
    if (!discountValid) next.discount = "Enter an amount such as 200 or 200.50";
    else if (selectedBatch && discountPaise > fee) next.discount = "The discount cannot be more than the fee";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    mutation.mutate({
      studentId,
      batchId,
      status,
      discountPaise,
      discountReason: discountPaise > 0 && reason.trim() ? reason.trim() : null,
    });
  };

  const batchUnavailable = lockedBatch !== null && batchesQuery.isSuccess && selectedBatch === null;

  return (
    <>
      <SheetHeader>
        <SheetTitle>Enroll a student</SheetTitle>
        <SheetDescription>
          Choose the student and the batch. The fee is copied now, so later fee changes will not affect it.
        </SheetDescription>
      </SheetHeader>

      <form
        id="enroll-form"
        onSubmit={handleSubmit}
        noValidate
        className="min-h-0 flex-1 space-y-6 overflow-y-auto px-4 pb-4"
      >
        {formError && (
          <Alert variant="destructive">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}

        <section className="space-y-3">
          <h3 className="text-sm font-semibold">Student</h3>
          {lockedStudent ? (
            <p className="rounded-lg border bg-muted/40 px-3 py-2 text-sm">{lockedStudent.name}</p>
          ) : (
            <div className="space-y-2">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by name, code, email or phone"
                  aria-label="Search students"
                  autoComplete="off"
                  autoFocus
                  className="pl-9"
                />
              </div>
              <div role="radiogroup" aria-label="Students" className="max-h-60 divide-y overflow-y-auto rounded-xl border">
                {studentsQuery.isPending ? (
                  <div role="status" aria-label="Loading students" className="space-y-2 p-3">
                    <Skeleton className="h-9 w-full" />
                    <Skeleton className="h-9 w-full" />
                  </div>
                ) : studentsQuery.isError && !studentsQuery.data ? (
                  <p className="p-4 text-sm text-destructive">Could not load students. Please try again.</p>
                ) : (studentsQuery.data ?? []).length === 0 ? (
                  <p className="p-4 text-sm text-muted-foreground">No active students match your search.</p>
                ) : (
                  (studentsQuery.data ?? []).map((student) => {
                    const blocked = student.enrolledStatus !== null;
                    return (
                      <button
                        key={student.id}
                        type="button"
                        role="radio"
                        aria-checked={studentId === student.id}
                        disabled={blocked}
                        onClick={() => setStudentId(student.id)}
                        className={cn(
                          "flex w-full items-center gap-3 p-3 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
                          studentId === student.id ? "bg-primary/10" : "hover:bg-muted/50",
                        )}
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{student.name}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            <span className="font-mono">{student.studentCode}</span>
                            {student.email || student.phone ? ` \u00b7 ${student.email ?? student.phone}` : ""}
                          </span>
                        </span>
                        {blocked && <Badge variant="secondary">Already enrolled</Badge>}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
          {errors.studentId && <p className="text-sm text-destructive">{errors.studentId}</p>}
        </section>

        <section className="space-y-3">
          <h3 className="text-sm font-semibold">Batch</h3>
          {lockedBatch ? (
            <div className="space-y-2">
              <p className="rounded-lg border bg-muted/40 px-3 py-2 text-sm">{lockedBatch.name}</p>
              {batchUnavailable && (
                <Alert variant="destructive">
                  <AlertDescription>
                    This batch is not accepting students right now. It may be full, closed or not published.
                  </AlertDescription>
                </Alert>
              )}
            </div>
          ) : (
            <FormField id="batchId" label="Batch" error={errors.batchId}>
              <NativeSelect
                id="batchId"
                value={batchId}
                onChange={(event) => setBatchId(event.target.value)}
                aria-invalid={Boolean(errors.batchId)}
              >
                <option value="">
                  {batchesQuery.isPending ? "Loading batches..." : "Choose a batch"}
                </option>
                {(batchesQuery.data ?? []).map((option) => {
                  const full = option.seatsLeft === 0;
                  const blocked = option.enrolledStatus !== null;
                  return (
                    <option key={option.id} value={option.id} disabled={full || blocked}>
                      {option.name} ({option.courseTitle}) {"\u00b7"} {formatFee(option.effectiveFeePaise)} {"\u00b7"}{" "}
                      {blocked ? "already enrolled" : seatsLeftLabel(option.seatsLeft)}
                    </option>
                  );
                })}
              </NativeSelect>
            </FormField>
          )}
          {!lockedBatch && batchesQuery.isSuccess && batchesQuery.data.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No batches are open for enrollment. Create a batch for a published course and open its enrollment first.
            </p>
          )}
          {selectedBatch && (
            <p className="text-xs text-muted-foreground">
              {formatDateRange(selectedBatch.startDate, selectedBatch.endDate)} &middot;{" "}
              {seatsLeftLabel(selectedBatch.seatsLeft)}
            </p>
          )}
          {lockedBatch && errors.batchId && <p className="text-sm text-destructive">{errors.batchId}</p>}
        </section>

        <section className="space-y-3">
          <h3 className="text-sm font-semibold">Enrollment status</h3>
          <div role="radiogroup" aria-label="Enrollment status" className="grid gap-2 sm:grid-cols-2">
            {STATUS_CHOICES.map((choice) => (
              <button
                key={choice.value}
                type="button"
                role="radio"
                aria-checked={status === choice.value}
                onClick={() => setStatus(choice.value)}
                className={cn(
                  "rounded-xl border p-3 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  status === choice.value ? "border-primary bg-primary/5" : "hover:bg-muted/50",
                )}
              >
                <span className="block font-medium">{choice.title}</span>
                <span className="block text-xs text-muted-foreground">{choice.text}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="text-sm font-semibold">Fee</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="discount"
              label="Discount"
              optional
              hint="In rupees."
              error={errors.discount}
            >
              <div className="relative">
                <span
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground"
                  aria-hidden="true"
                >
                  &#8377;
                </span>
                <Input
                  id="discount"
                  inputMode="decimal"
                  autoComplete="off"
                  className="pl-7"
                  value={discount}
                  onChange={(event) => setDiscount(event.target.value)}
                  aria-invalid={Boolean(errors.discount)}
                />
              </div>
            </FormField>
            {discountPaise > 0 && (
              <div className="space-y-2">
                <Label htmlFor="discount-reason">
                  Reason <span className="font-normal text-muted-foreground">(optional)</span>
                </Label>
                <Input
                  id="discount-reason"
                  autoComplete="off"
                  maxLength={300}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="For example sibling discount"
                />
              </div>
            )}
          </div>

          {selectedBatch && (
            <dl className="space-y-1.5 rounded-xl border bg-muted/30 p-4 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Fee</dt>
                <dd className="tabular-nums">{formatFee(fee)}</dd>
              </div>
              {discountPaise > 0 && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Discount</dt>
                  <dd className="tabular-nums">{`\u2212${formatFee(discountPaise)}`}</dd>
                </div>
              )}
              <div className="flex justify-between gap-4 border-t pt-2 font-semibold">
                <dt>Payable</dt>
                <dd className="tabular-nums">{formatFee(payable)}</dd>
              </div>
            </dl>
          )}
        </section>
      </form>

      <SheetFooter className="border-t sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" form="enroll-form" disabled={mutation.isPending || batchUnavailable}>
          {mutation.isPending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
          {mutation.isPending ? "Enrolling..." : "Enroll student"}
        </Button>
      </SheetFooter>
    </>
  );
}

interface EnrollStudentSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lockedBatch?: { id: string; name: string } | null;
  lockedStudent?: { id: string; name: string } | null;
}

export function EnrollStudentSheet({
  open,
  onOpenChange,
  lockedBatch = null,
  lockedStudent = null,
}: EnrollStudentSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className={sideSheetClassName}>
        <EnrollPanel lockedBatch={lockedBatch} lockedStudent={lockedStudent} onDone={() => onOpenChange(false)} />
      </SheetContent>
    </Sheet>
  );
}
