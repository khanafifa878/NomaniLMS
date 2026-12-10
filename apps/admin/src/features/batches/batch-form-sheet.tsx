import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link } from "react-router";
import { toast } from "sonner";
import { z } from "zod";
import { NativeSelect } from "@/components/native-select";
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
import { Textarea } from "@/components/ui/textarea";
import { fetchCenters } from "@/features/catalog/catalog-api";
import { FormField, describeError, sideSheetClassName } from "@/features/catalog/catalog-shared";
import type { Center } from "@/features/catalog/types";
import { paiseToRupees, rupeesToPaise } from "@/features/courses/course-utils";
import { fetchCourses } from "@/features/courses/courses-api";
import type { Course } from "@/features/courses/types";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { MODE_OPTIONS, dateInputValue } from "./batch-utils";
import { saveBatch } from "./batches-api";
import type { Batch } from "./types";

const feePattern = /^\d{1,7}(\.\d{1,2})?$/;

const batchFields = z.object({
  courseId: z.string().min(1, "Choose a course"),
  name: z.string().trim().min(3, "Enter at least 3 characters").max(100, "Use 100 characters or fewer"),
  mode: z.enum(["ONLINE", "OFFLINE", "HYBRID"]),
  centerId: z.string(),
  startDate: z.string().min(1, "Choose a start date"),
  endDate: z.string(),
  capacity: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || (/^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 1000),
      "Enter a whole number from 1 to 1000",
    ),
  fee: z
    .string()
    .trim()
    .refine((value) => value === "" || feePattern.test(value), "Enter an amount such as 1500 or 1500.50")
    .refine((value) => !feePattern.test(value) || Number(value) <= 1000000, "The maximum fee is 10,00,000 rupees"),
  scheduleNotes: z.string().trim().max(1000, "Use 1000 characters or fewer"),
});

const batchFormSchema = batchFields
  .refine((values) => values.mode === "ONLINE" || values.centerId !== "", {
    message: "Choose the center where classes are held",
    path: ["centerId"],
  })
  .refine((values) => values.endDate === "" || values.startDate === "" || values.endDate >= values.startDate, {
    message: "The end date cannot be before the start date",
    path: ["endDate"],
  });

type BatchFormValues = z.infer<typeof batchFormSchema>;

function toDefaults(batch: Batch | null, fixedCourseId: string | null): BatchFormValues {
  return {
    courseId: batch?.course.id ?? fixedCourseId ?? "",
    name: batch?.name ?? "",
    mode: batch?.mode ?? "ONLINE",
    centerId: batch?.center?.id ?? "",
    startDate: dateInputValue(batch?.startDate ?? null),
    endDate: dateInputValue(batch?.endDate ?? null),
    capacity: batch?.capacity == null ? "" : String(batch.capacity),
    fee: batch?.feePaiseOverride == null ? "" : paiseToRupees(batch.feePaiseOverride),
    scheduleNotes: batch?.scheduleNotes ?? "",
  };
}

const orNull = (value: string): string | null => {
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
};

function toPayload(values: BatchFormValues, editing: boolean) {
  const common = {
    name: values.name.trim(),
    mode: values.mode,
    centerId: values.mode === "ONLINE" ? null : values.centerId,
    startDate: values.startDate,
    endDate: orNull(values.endDate),
    capacity: values.capacity.trim() === "" ? null : Number(values.capacity),
    feePaiseOverride: values.fee.trim() === "" ? null : rupeesToPaise(values.fee),
    scheduleNotes: orNull(values.scheduleNotes),
  };
  return editing ? common : { courseId: values.courseId, ...common };
}

interface PanelProps {
  batch: Batch | null;
  lockedCourse: { id: string; title: string } | null;
  courses: Course[];
  centers: Center[];
  onDone: () => void;
}

function BatchFormPanel({ batch, lockedCourse, courses, centers, onDone }: PanelProps) {
  const queryClient = useQueryClient();
  const editing = batch !== null;
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    watch,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<BatchFormValues>({
    resolver: zodResolver(batchFormSchema),
    defaultValues: toDefaults(batch, lockedCourse?.id ?? null),
  });

  const mode = watch("mode");

  const field = (name: keyof BatchFormValues) => ({
    id: name,
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
    ...register(name),
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await saveBatch(batch?.id ?? null, toPayload(values, editing));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["batches"] }),
        queryClient.invalidateQueries({ queryKey: ["batch"] }),
        queryClient.invalidateQueries({ queryKey: ["courses"] }),
        queryClient.invalidateQueries({ queryKey: ["course"] }),
      ]);
      toast.success(editing ? "Batch saved" : "Batch created");
      onDone();
    } catch (error) {
      if (!(error instanceof ApiError)) {
        setFormError(describeError(error));
        return;
      }
      const unmatched: string[] = [];
      for (const detail of error.details ?? []) {
        const name = detail.path === "feePaiseOverride" ? "fee" : detail.path;
        if (name in batchFields.shape && !(name === "courseId" && (editing || lockedCourse))) {
          setError(name as keyof BatchFormValues, { message: detail.message });
        } else {
          unmatched.push(detail.message);
        }
      }
      if (unmatched.length > 0 || !error.details?.length) {
        setFormError(unmatched.length > 0 ? unmatched.join(" ") : error.message);
      }
    }
  });

  const fixedTitle = batch?.course.title ?? lockedCourse?.title ?? null;

  return (
    <>
      <SheetHeader>
        <SheetTitle>{editing ? "Edit batch" : "Add batch"}</SheetTitle>
        <SheetDescription>
          {editing
            ? `Update ${batch.name}. Changes apply as soon as you save.`
            : "A batch is one run of a course, with its own dates, seats and teachers."}
        </SheetDescription>
      </SheetHeader>

      <form
        id="batch-form"
        onSubmit={onSubmit}
        noValidate
        className="min-h-0 flex-1 space-y-6 overflow-y-auto px-4 pb-4"
      >
        {formError && (
          <Alert variant="destructive">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}

        <section className="space-y-4">
          <h3 className="text-sm font-semibold">Batch details</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            {fixedTitle ? (
              <div className="space-y-2 sm:col-span-2">
                <Label>Course</Label>
                <p className="rounded-lg border bg-muted/40 px-3 py-2 text-sm">{fixedTitle}</p>
              </div>
            ) : (
              <FormField id="courseId" label="Course" className="sm:col-span-2" error={errors.courseId?.message}>
                <NativeSelect {...field("courseId")}>
                  <option value="">Choose a course</option>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.title}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
            )}
            <FormField id="name" label="Batch name" className="sm:col-span-2" error={errors.name?.message}>
              <Input autoComplete="off" autoFocus placeholder="e.g. Morning batch, January 2027" {...field("name")} />
            </FormField>
          </div>
        </section>

        <section className="space-y-4">
          <h3 className="text-sm font-semibold">Schedule</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label id="mode-label">How is it taught?</Label>
              <div role="radiogroup" aria-labelledby="mode-label" className="inline-flex rounded-lg bg-muted p-1">
                {MODE_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={mode === option.value}
                    onClick={() => setValue("mode", option.value, { shouldDirty: true })}
                    className={cn(
                      "rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      mode === option.value
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            {mode !== "ONLINE" && (
              <div className="sm:col-span-2">
                <FormField id="centerId" label="Center" error={errors.centerId?.message}>
                  <NativeSelect {...field("centerId")}>
                    <option value="">Choose a center</option>
                    {centers.map((center) => (
                      <option key={center.id} value={center.id}>
                        {center.name} ({center.code})
                      </option>
                    ))}
                  </NativeSelect>
                </FormField>
                {centers.length === 0 && (
                  <p className="mt-2 text-sm text-muted-foreground">
                    There are no active centers yet.{" "}
                    <Link to="/centers" className="font-medium text-foreground underline underline-offset-4">
                      Create one first
                    </Link>
                    .
                  </p>
                )}
              </div>
            )}

            <FormField id="startDate" label="Start date" error={errors.startDate?.message}>
              <Input type="date" {...field("startDate")} />
            </FormField>
            <FormField id="endDate" label="End date" optional error={errors.endDate?.message}>
              <Input type="date" {...field("endDate")} />
            </FormField>
          </div>
        </section>

        <section className="space-y-4">
          <h3 className="text-sm font-semibold">Seats and fee</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="capacity"
              label="Seats"
              optional
              hint={
                editing && batch.enrolledCount > 0
                  ? `${batch.enrolledCount} seats are taken. Leave empty for no limit.`
                  : "Leave empty for no limit."
              }
              error={errors.capacity?.message}
            >
              <Input inputMode="numeric" autoComplete="off" {...field("capacity")} />
            </FormField>
            <FormField
              id="fee"
              label="Custom fee"
              optional
              hint="In rupees. Leave empty to use the course fee."
              error={errors.fee?.message}
            >
              <div className="relative">
                <span
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground"
                  aria-hidden="true"
                >
                  &#8377;
                </span>
                <Input inputMode="decimal" autoComplete="off" className="pl-7" {...field("fee")} />
              </div>
            </FormField>
          </div>
        </section>

        <section className="space-y-4">
          <h3 className="text-sm font-semibold">Notes</h3>
          <FormField
            id="scheduleNotes"
            label="Schedule notes"
            optional
            hint="For example class days and timings."
            error={errors.scheduleNotes?.message}
          >
            <Textarea rows={4} {...field("scheduleNotes")} />
          </FormField>
        </section>
      </form>

      <SheetFooter className="border-t sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" form="batch-form" disabled={isSubmitting || (editing && !isDirty)}>
          {isSubmitting && <LoaderCircle className="animate-spin" aria-hidden="true" />}
          {isSubmitting ? "Saving..." : editing ? "Save changes" : "Create batch"}
        </Button>
      </SheetFooter>
    </>
  );
}

interface BatchFormSheetProps {
  batch: Batch | null;
  lockedCourse?: { id: string; title: string } | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function BatchFormSheet({ batch, lockedCourse = null, open, onOpenChange }: BatchFormSheetProps) {
  const needCourses = batch === null && lockedCourse === null;

  const centersQuery = useQuery({ queryKey: ["centers"], queryFn: fetchCenters, enabled: open });
  const coursesQuery = useQuery({
    queryKey: ["courses", "options"],
    queryFn: () => fetchCourses({ search: "", status: "", categoryId: "", page: 1, pageSize: 100 }),
    enabled: open && needCourses,
  });

  const courses = (coursesQuery.data?.items ?? []).filter((course) => course.status !== "ARCHIVED");
  // New batches can only use active centers. An edited batch keeps its current one.
  const centers = (centersQuery.data ?? []).filter((center) => center.isActive || center.id === batch?.center?.id);

  const loading = centersQuery.isPending || (needCourses && coursesQuery.isPending);
  const failed = centersQuery.isError || (needCourses && coursesQuery.isError);
  const title = batch ? "Edit batch" : "Add batch";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className={sideSheetClassName}>
        {loading ? (
          <>
            <SheetHeader>
              <SheetTitle>{title}</SheetTitle>
              <SheetDescription>Loading...</SheetDescription>
            </SheetHeader>
            <div role="status" aria-label="Loading form" className="space-y-4 px-4">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-2/3" />
            </div>
          </>
        ) : failed ? (
          <>
            <SheetHeader>
              <SheetTitle>{title}</SheetTitle>
              <SheetDescription>Could not load the form options.</SheetDescription>
            </SheetHeader>
            <div className="px-4">
              <Button
                variant="outline"
                onClick={() => {
                  void centersQuery.refetch();
                  void coursesQuery.refetch();
                }}
              >
                Retry
              </Button>
            </div>
          </>
        ) : (
          <BatchFormPanel
            key={`${batch?.id ?? "new"}-${batch?.updatedAt ?? ""}`}
            batch={batch}
            lockedCourse={lockedCourse}
            courses={courses}
            centers={centers}
            onDone={() => onOpenChange(false)}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}
