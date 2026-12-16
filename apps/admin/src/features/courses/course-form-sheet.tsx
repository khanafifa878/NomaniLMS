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
import { ImageUpload } from "@/components/image-upload";
import { fetchCategories } from "@/features/catalog/catalog-api";
import { FormField, describeError, sideSheetClassName } from "@/features/catalog/catalog-shared";
import type { Category } from "@/features/catalog/types";
import { ApiError } from "@/lib/api";
import { LANGUAGE_OPTIONS, LEVEL_OPTIONS, UNIT_OPTIONS, paiseToRupees, rupeesToPaise } from "./course-utils";
import { saveCourse } from "./courses-api";
import type { Course } from "./types";

const feePattern = /^\d{1,7}(\.\d{1,2})?$/;

const courseFormSchema = z.object({
  title: z.string().trim().min(3, "Enter at least 3 characters").max(120, "Use 120 characters or fewer"),
  categoryId: z.string().min(1, "Choose a category"),
  level: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]),
  language: z.string().min(2, "Choose a language"),
  durationValue: z
    .string()
    .trim()
    .refine(
      (value) => /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 3650,
      "Enter a whole number from 1 to 3650",
    ),
  durationUnit: z.enum(["DAYS", "WEEKS", "MONTHS"]),
  fee: z
    .string()
    .trim()
    .refine((value) => feePattern.test(value), "Enter an amount such as 1500 or 1500.50")
    .refine((value) => !feePattern.test(value) || Number(value) <= 1000000, "The maximum fee is 10,00,000 rupees"),
  shortDescription: z.string().trim().max(200, "Use 200 characters or fewer"),
  description: z.string().trim().max(5000, "Use 5000 characters or fewer"),
  isFeatured: z.boolean(),
  thumbnailUrl: z.string(),
});

type CourseFormValues = z.infer<typeof courseFormSchema>;

function toDefaults(course: Course | null): CourseFormValues {
  return {
    title: course?.title ?? "",
    categoryId: course?.category.id ?? "",
    level: course?.level ?? "BEGINNER",
    language: course?.language ?? "en",
    durationValue: course ? String(course.durationValue) : "",
    durationUnit: course?.durationUnit ?? "MONTHS",
    fee: course ? paiseToRupees(course.feePaise) : "",
    shortDescription: course?.shortDescription ?? "",
    description: course?.description ?? "",
    isFeatured: course?.isFeatured ?? false,
    thumbnailUrl: course?.thumbnailUrl ?? "",
  };
}

const orNull = (value: string): string | null => {
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
};

function toPayload(values: CourseFormValues) {
  return {
    title: values.title.trim(),
    categoryId: values.categoryId,
    level: values.level,
    language: values.language,
    durationValue: Number(values.durationValue),
    durationUnit: values.durationUnit,
    feePaise: rupeesToPaise(values.fee),
    shortDescription: orNull(values.shortDescription),
    description: orNull(values.description),
    isFeatured: values.isFeatured,
    thumbnailUrl: orNull(values.thumbnailUrl),
  };
}

interface FormPanelProps {
  course: Course | null;
  categories: Category[];
  onDone: () => void;
}

function CourseFormPanel({ course, categories, onDone }: FormPanelProps) {
  const queryClient = useQueryClient();
  const editing = course !== null;
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    watch,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<CourseFormValues>({
    resolver: zodResolver(courseFormSchema),
    defaultValues: toDefaults(course),
  });

  const field = (name: keyof CourseFormValues) => ({
    id: name,
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
    ...register(name),
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await saveCourse(course?.id ?? null, toPayload(values));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["courses"] }),
        queryClient.invalidateQueries({ queryKey: ["course"] }),
        queryClient.invalidateQueries({ queryKey: ["categories"] }),
      ]);
      toast.success(editing ? "Course saved" : "Course created");
      onDone();
    } catch (error) {
      if (!(error instanceof ApiError)) {
        setFormError(describeError(error));
        return;
      }
      const unmatched: string[] = [];
      for (const detail of error.details ?? []) {
        const name = detail.path === "feePaise" ? "fee" : detail.path;
        if (name in courseFormSchema.shape) {
          setError(name as keyof CourseFormValues, { message: detail.message });
        } else {
          unmatched.push(detail.message);
        }
      }
      if (unmatched.length > 0 || !error.details?.length) {
        setFormError(unmatched.length > 0 ? unmatched.join(" ") : error.message);
      }
    }
  });

  return (
    <>
      <SheetHeader>
        <SheetTitle>{editing ? "Edit course" : "Add course"}</SheetTitle>
        <SheetDescription>
          {editing
            ? `Update ${course.title}. Changes apply as soon as you save.`
            : "New courses start as drafts. Publish them when they are ready."}
        </SheetDescription>
      </SheetHeader>

      <form
        id="course-form"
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
          <h3 className="text-sm font-semibold">Course details</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <ImageUpload
              label="Course thumbnail"
              className="sm:col-span-2"
              value={watch("thumbnailUrl") || null}
              onChange={(url) => setValue("thumbnailUrl", url ?? "", { shouldDirty: true })}
            />
            <FormField id="title" label="Title" className="sm:col-span-2" error={errors.title?.message}>
              <Input autoComplete="off" autoFocus {...field("title")} />
            </FormField>

            <FormField id="categoryId" label="Category" className="sm:col-span-2" error={errors.categoryId?.message}>
              <NativeSelect {...field("categoryId")}>
                <option value="">Choose a category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
            {categories.length === 0 && (
              <p className="text-sm text-muted-foreground sm:col-span-2">
                There are no active categories yet.{" "}
                <Link to="/categories" className="font-medium text-foreground underline underline-offset-4">
                  Create one first
                </Link>
                .
              </p>
            )}

            <FormField id="level" label="Level" error={errors.level?.message}>
              <NativeSelect {...field("level")}>
                {LEVEL_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
            <FormField id="language" label="Language of teaching" error={errors.language?.message}>
              <NativeSelect {...field("language")}>
                {LANGUAGE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
          </div>
        </section>

        <section className="space-y-4">
          <h3 className="text-sm font-semibold">Duration and fee</h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField id="durationValue" label="Duration" error={errors.durationValue?.message}>
              <Input inputMode="numeric" autoComplete="off" placeholder="e.g. 3" {...field("durationValue")} />
            </FormField>
            <FormField id="durationUnit" label="Unit" error={errors.durationUnit?.message}>
              <NativeSelect {...field("durationUnit")}>
                {UNIT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
            <FormField id="fee" label="Fee" hint="In rupees. Use 0 for a free course." error={errors.fee?.message}>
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
          <h3 className="text-sm font-semibold">About the course</h3>
          <FormField
            id="shortDescription"
            label="Short description"
            optional
            hint="One line shown in lists."
            error={errors.shortDescription?.message}
          >
            <Input autoComplete="off" {...field("shortDescription")} />
          </FormField>
          <FormField id="description" label="Full description" optional error={errors.description?.message}>
            <Textarea rows={6} {...field("description")} />
          </FormField>
          <label className="flex items-start gap-3 rounded-lg border p-3 text-sm">
            <input type="checkbox" className="mt-0.5 size-4 accent-primary" {...register("isFeatured")} />
            <span>
              <span className="block font-medium">Featured course</span>
              <span className="block text-muted-foreground">Highlight it for students once it is published.</span>
            </span>
          </label>
        </section>
      </form>

      <SheetFooter className="border-t sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button
          type="submit"
          form="course-form"
          disabled={isSubmitting || categories.length === 0 || (editing && !isDirty)}
        >
          {isSubmitting && <LoaderCircle className="animate-spin" aria-hidden="true" />}
          {isSubmitting ? "Saving..." : editing ? "Save changes" : "Create course"}
        </Button>
      </SheetFooter>
    </>
  );
}

interface CourseFormSheetProps {
  course: Course | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CourseFormSheet({ course, open, onOpenChange }: CourseFormSheetProps) {
  const categoriesQuery = useQuery({ queryKey: ["categories"], queryFn: fetchCategories, enabled: open });

  // New courses can only use active categories. An edited course keeps its current one.
  const categories = (categoriesQuery.data ?? []).filter(
    (category) => category.isActive || category.id === course?.category.id,
  );

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className={sideSheetClassName}>
        {categoriesQuery.isPending ? (
          <>
            <SheetHeader>
              <SheetTitle>{course ? "Edit course" : "Add course"}</SheetTitle>
              <SheetDescription>Loading categories...</SheetDescription>
            </SheetHeader>
            <div role="status" aria-label="Loading form" className="space-y-4 px-4">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-2/3" />
            </div>
          </>
        ) : categoriesQuery.isError ? (
          <>
            <SheetHeader>
              <SheetTitle>{course ? "Edit course" : "Add course"}</SheetTitle>
              <SheetDescription>Could not load the categories.</SheetDescription>
            </SheetHeader>
            <div className="px-4">
              <Button variant="outline" onClick={() => void categoriesQuery.refetch()}>
                Retry
              </Button>
            </div>
          </>
        ) : (
          <CourseFormPanel
            key={`${course?.id ?? "new"}-${course?.updatedAt ?? ""}`}
            course={course}
            categories={categories}
            onDone={() => onOpenChange(false)}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}
