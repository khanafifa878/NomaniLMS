import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { PageHeader } from "@/components/page-header";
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { ImageUpload } from "@/components/image-upload";
import { CourseThumbnail } from "@/features/courses/course-thumbnail";
import { ApiError } from "@/lib/api";
import { deleteCategory, fetchCategories, saveCategory } from "./catalog-api";
import {
  ActiveBadge,
  ActiveToggle,
  ConfirmDeleteDialog,
  EmptyCatalog,
  FormField,
  ListSkeleton,
  LoadError,
  describeError,
  sideSheetClassName,
} from "./catalog-shared";
import type { Category } from "./types";

const categorySchema = z.object({
  name: z.string().trim().min(2, "Enter at least 2 characters").max(80, "Use 80 characters or fewer"),
  description: z.string().trim().max(500, "Use 500 characters or fewer"),
  sortOrder: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || (/^\d+$/.test(value) && Number(value) <= 10000),
      "Enter a whole number from 0 to 10000",
    ),
  isActive: z.boolean(),
  imageUrl: z.string(),
});

type CategoryFormValues = z.infer<typeof categorySchema>;

function toPayload(values: CategoryFormValues) {
  const description = values.description.trim();
  return {
    name: values.name.trim(),
    description: description === "" ? null : description,
    sortOrder: values.sortOrder.trim() === "" ? 0 : Number(values.sortOrder),
    isActive: values.isActive,
    imageUrl: values.imageUrl.trim() === "" ? null : values.imageUrl.trim(),
  };
}

interface PanelProps {
  category: Category | null;
  onDone: () => void;
}

function CategoryPanel({ category, onDone }: PanelProps) {
  const queryClient = useQueryClient();
  const editing = category !== null;
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    watch,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: category?.name ?? "",
      description: category?.description ?? "",
      sortOrder: category ? String(category.sortOrder) : "",
      isActive: category?.isActive ?? true,
      imageUrl: category?.imageUrl ?? "",
    },
  });

  const isActive = watch("isActive");

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await saveCategory(category?.id ?? null, toPayload(values));
      await queryClient.invalidateQueries({ queryKey: ["categories"] });
      toast.success(editing ? "Category saved" : "Category created");
      onDone();
    } catch (error) {
      if (error instanceof ApiError && error.code === "CONFLICT") {
        setError("name", { message: error.message });
        return;
      }
      setFormError(describeError(error));
    }
  });

  return (
    <>
      <SheetHeader>
        <SheetTitle>{editing ? "Edit category" : "Add category"}</SheetTitle>
        <SheetDescription>
          {editing
            ? `Update ${category.name}. The web address stays the same when you rename it.`
            : "Categories group courses so students can find them."}
        </SheetDescription>
      </SheetHeader>

      <form
        id="category-form"
        onSubmit={onSubmit}
        noValidate
        className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 pb-4"
      >
        {formError && <p className="text-sm text-destructive">{formError}</p>}

        <ImageUpload
          label="Category image"
          value={watch("imageUrl") || null}
          onChange={(url) => setValue("imageUrl", url ?? "", { shouldDirty: true })}
        />

        <FormField id="name" label="Name" error={errors.name?.message}>
          <Input
            id="name"
            autoComplete="off"
            autoFocus
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "name-error" : undefined}
            {...register("name")}
          />
        </FormField>

        <FormField id="description" label="Description" optional error={errors.description?.message}>
          <Textarea id="description" rows={3} {...register("description")} />
        </FormField>

        <FormField
          id="sortOrder"
          label="Display order"
          optional
          hint="Lower numbers appear first."
          error={errors.sortOrder?.message}
        >
          <Input id="sortOrder" inputMode="numeric" autoComplete="off" {...register("sortOrder")} />
        </FormField>

        <div className="space-y-2">
          <Label>Status</Label>
          <div>
            <ActiveToggle
              value={isActive}
              onChange={(next) => setValue("isActive", next, { shouldDirty: true })}
            />
          </div>
          <p className="text-xs text-muted-foreground">Inactive categories are hidden from students.</p>
        </div>
      </form>

      <SheetFooter className="border-t sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" form="category-form" disabled={isSubmitting || (editing && !isDirty)}>
          {isSubmitting && <LoaderCircle className="animate-spin" aria-hidden="true" />}
          {isSubmitting ? "Saving..." : editing ? "Save changes" : "Create category"}
        </Button>
      </SheetFooter>
    </>
  );
}

export function CategoriesPage() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteCategory(id),
    onSuccess: async () => {
      toast.success("Category deleted");
      setDeleting(null);
      await queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
  });

  const openCreate = () => {
    setEditing(null);
    setSheetOpen(true);
  };
  const openEdit = (category: Category) => {
    setEditing(category);
    setSheetOpen(true);
  };
  const closeDelete = () => {
    setDeleting(null);
    deleteMutation.reset();
  };

  const items = query.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Categories"
        description="Group courses so students can find them. Lower order numbers appear first."
      >
        <Button onClick={openCreate}>
          <Plus aria-hidden="true" />
          Add category
        </Button>
      </PageHeader>

      {query.isPending ? (
        <ListSkeleton label="Loading categories" />
      ) : query.isError ? (
        <LoadError message="Could not load categories." onRetry={() => void query.refetch()} />
      ) : items && items.length === 0 ? (
        <EmptyCatalog
          icon={Tags}
          title="No categories yet"
          description="Add the first category, for example Quran Studies or Arabic Language."
          actionLabel="Add category"
          onAction={openCreate}
        />
      ) : items ? (
        <div className="animate-in fade-in-0 overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Name</TableHead>
                <TableHead className="hidden sm:table-cell">Courses</TableHead>
                <TableHead className="hidden md:table-cell">Order</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-24">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((category) => (
                <TableRow key={category.id}>
                  <TableCell>
                    <div className="flex min-w-0 items-center gap-3"><CourseThumbnail url={category.imageUrl} title={category.name} className="size-11 shrink-0" /><div className="min-w-0">
                      <p className="truncate font-medium">{category.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {category.description ?? `/${category.slug}`}
                      </p>
                    </div></div>
                  </TableCell>
                  <TableCell className="hidden tabular-nums sm:table-cell">{category.courseCount}</TableCell>
                  <TableCell className="hidden tabular-nums md:table-cell">{category.sortOrder}</TableCell>
                  <TableCell>
                    <ActiveBadge active={category.isActive} />
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEdit(category)}
                        aria-label={`Edit ${category.name}`}
                      >
                        <Pencil aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleting(category)}
                        disabled={category.courseCount > 0}
                        title={category.courseCount > 0 ? "In use by courses. Deactivate it instead." : "Delete"}
                        aria-label={`Delete ${category.name}`}
                      >
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : null}

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className={sideSheetClassName}>
          <CategoryPanel
            key={`${editing?.id ?? "new"}-${editing?.updatedAt ?? ""}`}
            category={editing}
            onDone={() => setSheetOpen(false)}
          />
        </SheetContent>
      </Sheet>

      <ConfirmDeleteDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) closeDelete();
        }}
        title={`Delete ${deleting?.name ?? "category"}?`}
        description="This permanently removes the category. Categories that have courses cannot be deleted."
        pending={deleteMutation.isPending}
        error={deleteMutation.isError ? describeError(deleteMutation.error) : null}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting.id);
        }}
      />
    </div>
  );
}
