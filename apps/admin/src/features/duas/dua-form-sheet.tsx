import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";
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
import { FormField, describeError, sideSheetClassName } from "@/features/catalog/catalog-shared";
import { ApiError } from "@/lib/api";
import { fetchDuaCategories, saveDua } from "./duas-api";
import type { Dua, DuaCategory } from "./types";

const duaFormSchema = z.object({
  categoryId: z.string().min(1, "Choose a category"),
  title: z.string().trim().min(2, "Enter at least 2 characters").max(160, "Use 160 characters or fewer"),
  titleUrdu: z.string().trim().max(160, "Use 160 characters or fewer"),
  arabic: z.string().trim().min(1, "Enter the Arabic text").max(5000, "Use 5000 characters or fewer"),
  transliteration: z.string().trim().max(3000, "Use 3000 characters or fewer"),
  translationUrdu: z.string().trim().max(3000, "Use 3000 characters or fewer"),
  translationEnglish: z.string().trim().max(3000, "Use 3000 characters or fewer"),
  reference: z.string().trim().max(300, "Use 300 characters or fewer"),
  virtue: z.string().trim().max(1000, "Use 1000 characters or fewer"),
  repeatCount: z
    .string()
    .trim()
    .refine((value) => /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 1000, "Enter a whole number from 1 to 1000"),
  sortOrder: z
    .string()
    .trim()
    .refine((value) => value === "" || (/^\d+$/.test(value) && Number(value) <= 100000), "Enter a whole number from 0 to 100000"),
  featuredOn: z.string().refine((value) => value === "" || /^\d{4}-\d{2}-\d{2}$/.test(value), "Enter a valid date"),
  isPublished: z.boolean(),
});

type DuaFormValues = z.infer<typeof duaFormSchema>;

function toDefaults(dua: Dua | null): DuaFormValues {
  return {
    categoryId: dua?.categoryId ?? "",
    title: dua?.title ?? "",
    titleUrdu: dua?.titleUrdu ?? "",
    arabic: dua?.arabic ?? "",
    transliteration: dua?.transliteration ?? "",
    translationUrdu: dua?.translationUrdu ?? "",
    translationEnglish: dua?.translationEnglish ?? "",
    reference: dua?.reference ?? "",
    virtue: dua?.virtue ?? "",
    repeatCount: dua ? String(dua.repeatCount) : "1",
    sortOrder: dua ? String(dua.sortOrder) : "",
    featuredOn: dua?.featuredOn ? dua.featuredOn.slice(0, 10) : "",
    isPublished: dua?.isPublished ?? false,
  };
}

const orNull = (value: string): string | null => {
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
};

function toPayload(values: DuaFormValues) {
  return {
    categoryId: values.categoryId,
    title: values.title.trim(),
    titleUrdu: orNull(values.titleUrdu),
    arabic: values.arabic.trim(),
    transliteration: orNull(values.transliteration),
    translationUrdu: orNull(values.translationUrdu),
    translationEnglish: orNull(values.translationEnglish),
    reference: orNull(values.reference),
    virtue: orNull(values.virtue),
    repeatCount: Number(values.repeatCount),
    sortOrder: values.sortOrder.trim() === "" ? 0 : Number(values.sortOrder),
    featuredOn: values.featuredOn === "" ? null : values.featuredOn,
    isPublished: values.isPublished,
  };
}

interface PanelProps {
  dua: Dua | null;
  categories: DuaCategory[];
  onDone: () => void;
}

function DuaFormPanel({ dua, categories, onDone }: PanelProps) {
  const queryClient = useQueryClient();
  const editing = dua !== null;
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<DuaFormValues>({
    resolver: zodResolver(duaFormSchema),
    defaultValues: toDefaults(dua),
  });

  const field = (name: keyof DuaFormValues) => ({
    id: name,
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
    ...register(name),
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await saveDua(dua?.id ?? null, toPayload(values));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["duas"] }),
        queryClient.invalidateQueries({ queryKey: ["dua-categories"] }),
      ]);
      toast.success(editing ? "Dua saved" : "Dua created");
      onDone();
    } catch (error) {
      if (!(error instanceof ApiError)) {
        setFormError(describeError(error));
        return;
      }
      const unmatched: string[] = [];
      for (const detail of error.details ?? []) {
        if (detail.path in duaFormSchema.shape) {
          setError(detail.path as keyof DuaFormValues, { message: detail.message });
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
        <SheetTitle>{editing ? "Edit dua" : "Add dua"}</SheetTitle>
        <SheetDescription>
          {editing
            ? `Update ${dua.title}. Changes show in the student app as soon as you save.`
            : "New duas start as drafts. Publish them once the Arabic text has been checked."}
        </SheetDescription>
      </SheetHeader>

      <form
        id="dua-form"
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
          <h3 className="text-sm font-semibold">Dua</h3>
          <div className="grid gap-4 sm:grid-cols-2">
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
            <FormField id="title" label="Title (English)" error={errors.title?.message}>
              <Input autoComplete="off" {...field("title")} />
            </FormField>
            <FormField id="titleUrdu" label="Title (Urdu)" optional error={errors.titleUrdu?.message}>
              <Input dir="rtl" lang="ur" autoComplete="off" {...field("titleUrdu")} />
            </FormField>
          </div>
          <FormField
            id="arabic"
            label="Arabic text"
            hint={
              editing && dua.reviewedAt
                ? "This dua is marked as reviewed. If you change the Arabic text, it will need to be reviewed again."
                : "Copy the text from a trusted source and include all the marks."
            }
            error={errors.arabic?.message}
          >
            <Textarea dir="rtl" lang="ar" rows={4} className="text-xl leading-loose" {...field("arabic")} />
          </FormField>
        </section>

        <section className="space-y-4">
          <h3 className="text-sm font-semibold">Meaning</h3>
          <FormField id="transliteration" label="Transliteration" optional hint="How to read it in English letters." error={errors.transliteration?.message}>
            <Textarea rows={2} {...field("transliteration")} />
          </FormField>
          <FormField id="translationUrdu" label="Meaning in Urdu" optional error={errors.translationUrdu?.message}>
            <Textarea dir="rtl" lang="ur" rows={3} className="text-lg leading-loose" {...field("translationUrdu")} />
          </FormField>
          <FormField id="translationEnglish" label="Meaning in English" optional error={errors.translationEnglish?.message}>
            <Textarea rows={3} {...field("translationEnglish")} />
          </FormField>
          <FormField id="reference" label="Reference" optional hint="For example the book of Hadith, or the surah and ayah." error={errors.reference?.message}>
            <Input autoComplete="off" {...field("reference")} />
          </FormField>
          <FormField id="virtue" label="Virtue or note" optional error={errors.virtue?.message}>
            <Textarea rows={2} {...field("virtue")} />
          </FormField>
        </section>

        <section className="space-y-4">
          <h3 className="text-sm font-semibold">Settings</h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField id="repeatCount" label="Repeat count" hint="For adhkar, such as 33." error={errors.repeatCount?.message}>
              <Input inputMode="numeric" autoComplete="off" {...field("repeatCount")} />
            </FormField>
            <FormField id="sortOrder" label="Display order" optional hint="Lower comes first." error={errors.sortOrder?.message}>
              <Input inputMode="numeric" autoComplete="off" {...field("sortOrder")} />
            </FormField>
            <FormField id="featuredOn" label="Dua of the day" optional hint="Show it on this date." error={errors.featuredOn?.message}>
              <Input type="date" {...field("featuredOn")} />
            </FormField>
          </div>
          <label className="flex items-start gap-3 rounded-lg border p-3 text-sm">
            <input type="checkbox" className="mt-0.5 size-4 accent-primary" {...register("isPublished")} />
            <span>
              <span className="block font-medium">Published</span>
              <span className="block text-muted-foreground">
                Students can see published duas. Please have the Arabic text reviewed first.
              </span>
            </span>
          </label>
        </section>
      </form>

      <SheetFooter className="border-t sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" form="dua-form" disabled={isSubmitting || categories.length === 0 || (editing && !isDirty)}>
          {isSubmitting && <LoaderCircle className="animate-spin" aria-hidden="true" />}
          {isSubmitting ? "Saving..." : editing ? "Save changes" : "Create dua"}
        </Button>
      </SheetFooter>
    </>
  );
}

interface DuaFormSheetProps {
  dua: Dua | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DuaFormSheet({ dua, open, onOpenChange }: DuaFormSheetProps) {
  const categoriesQuery = useQuery({ queryKey: ["dua-categories"], queryFn: fetchDuaCategories, enabled: open });

  // New duas can only use active categories. An edited dua keeps its current one.
  const categories = (categoriesQuery.data ?? []).filter((category) => category.isActive || category.id === dua?.categoryId);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className={sideSheetClassName}>
        {categoriesQuery.isPending ? (
          <>
            <SheetHeader>
              <SheetTitle>{dua ? "Edit dua" : "Add dua"}</SheetTitle>
              <SheetDescription>Loading categories...</SheetDescription>
            </SheetHeader>
            <div role="status" aria-label="Loading form" className="space-y-4 px-4">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-9 w-2/3" />
            </div>
          </>
        ) : categoriesQuery.isError ? (
          <>
            <SheetHeader>
              <SheetTitle>{dua ? "Edit dua" : "Add dua"}</SheetTitle>
              <SheetDescription>Could not load the categories.</SheetDescription>
            </SheetHeader>
            <div className="px-4">
              <Button variant="outline" onClick={() => void categoriesQuery.refetch()}>
                Retry
              </Button>
            </div>
          </>
        ) : (
          <DuaFormPanel
            key={`${dua?.id ?? "new"}-${dua?.updatedAt ?? ""}`}
            dua={dua}
            categories={categories}
            onDone={() => onOpenChange(false)}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}