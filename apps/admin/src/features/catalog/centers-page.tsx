import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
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
import { ApiError } from "@/lib/api";
import { deleteCenter, fetchCenters, saveCenter } from "./catalog-api";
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
import type { Center } from "./types";

const phonePattern = /^\+?[\d\s-]{10,15}$/;

const centerSchema = z.object({
  name: z.string().trim().min(2, "Enter at least 2 characters").max(100, "Use 100 characters or fewer"),
  code: z.string().trim().regex(/^[A-Za-z0-9-]{2,12}$/, "Use 2 to 12 letters, numbers or hyphens"),
  phone: z
    .string()
    .trim()
    .refine((value) => value === "" || phonePattern.test(value), "Enter a valid phone number"),
  addressLine: z.string().trim().max(200, "Use 200 characters or fewer"),
  city: z.string().trim().max(80, "Use 80 characters or fewer"),
  state: z.string().trim().max(80, "Use 80 characters or fewer"),
  postalCode: z.string().trim().max(12, "Use 12 characters or fewer"),
  isActive: z.boolean(),
});

type CenterFormValues = z.infer<typeof centerSchema>;

const orNull = (value: string): string | null => {
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
};

function toPayload(values: CenterFormValues) {
  return {
    name: values.name.trim(),
    code: values.code.trim().toUpperCase(),
    phone: orNull(values.phone),
    addressLine: orNull(values.addressLine),
    city: orNull(values.city),
    state: orNull(values.state),
    postalCode: orNull(values.postalCode),
    isActive: values.isActive,
  };
}

function locationOf(center: Center): string {
  return [center.city, center.state].filter(Boolean).join(", ") || "Not set";
}

interface PanelProps {
  center: Center | null;
  onDone: () => void;
}

function CenterPanel({ center, onDone }: PanelProps) {
  const queryClient = useQueryClient();
  const editing = center !== null;
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    watch,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<CenterFormValues>({
    resolver: zodResolver(centerSchema),
    defaultValues: {
      name: center?.name ?? "",
      code: center?.code ?? "",
      phone: center?.phone ?? "",
      addressLine: center?.addressLine ?? "",
      city: center?.city ?? "",
      state: center?.state ?? "",
      postalCode: center?.postalCode ?? "",
      isActive: center?.isActive ?? true,
    },
  });

  const isActive = watch("isActive");

  const field = (name: keyof CenterFormValues) => ({
    id: name,
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
    ...register(name),
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await saveCenter(center?.id ?? null, toPayload(values));
      await queryClient.invalidateQueries({ queryKey: ["centers"] });
      toast.success(editing ? "Center saved" : "Center created");
      onDone();
    } catch (error) {
      if (error instanceof ApiError && error.code === "CONFLICT") {
        setError("code", { message: error.message });
        return;
      }
      setFormError(describeError(error));
    }
  });

  return (
    <>
      <SheetHeader>
        <SheetTitle>{editing ? "Edit center" : "Add center"}</SheetTitle>
        <SheetDescription>
          A center is a physical branch where offline classes are held.
        </SheetDescription>
      </SheetHeader>

      <form
        id="center-form"
        onSubmit={onSubmit}
        noValidate
        className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 pb-4"
      >
        {formError && <p className="text-sm text-destructive">{formError}</p>}

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="name" label="Name" className="sm:col-span-2" error={errors.name?.message}>
            <Input autoComplete="off" autoFocus {...field("name")} />
          </FormField>
          <FormField
            id="code"
            label="Code"
            hint="Short and unique, for example MAIN."
            error={errors.code?.message}
          >
            <Input autoComplete="off" className="uppercase" {...field("code")} />
          </FormField>
          <FormField id="phone" label="Phone" optional error={errors.phone?.message}>
            <Input type="tel" autoComplete="off" {...field("phone")} />
          </FormField>
          <FormField
            id="addressLine"
            label="Address"
            optional
            className="sm:col-span-2"
            error={errors.addressLine?.message}
          >
            <Input autoComplete="off" {...field("addressLine")} />
          </FormField>
          <FormField id="city" label="City" optional error={errors.city?.message}>
            <Input autoComplete="off" {...field("city")} />
          </FormField>
          <FormField id="state" label="State" optional error={errors.state?.message}>
            <Input autoComplete="off" {...field("state")} />
          </FormField>
          <FormField id="postalCode" label="Postal code" optional error={errors.postalCode?.message}>
            <Input autoComplete="off" inputMode="numeric" {...field("postalCode")} />
          </FormField>
        </div>

        <div className="space-y-2">
          <Label>Status</Label>
          <div>
            <ActiveToggle
              value={isActive}
              onChange={(next) => setValue("isActive", next, { shouldDirty: true })}
            />
          </div>
          <p className="text-xs text-muted-foreground">Inactive centers cannot be chosen for new batches.</p>
        </div>
      </form>

      <SheetFooter className="border-t sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" form="center-form" disabled={isSubmitting || (editing && !isDirty)}>
          {isSubmitting && <LoaderCircle className="animate-spin" aria-hidden="true" />}
          {isSubmitting ? "Saving..." : editing ? "Save changes" : "Create center"}
        </Button>
      </SheetFooter>
    </>
  );
}

export function CentersPage() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["centers"], queryFn: fetchCenters });
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Center | null>(null);
  const [deleting, setDeleting] = useState<Center | null>(null);

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteCenter(id),
    onSuccess: async () => {
      toast.success("Center deleted");
      setDeleting(null);
      await queryClient.invalidateQueries({ queryKey: ["centers"] });
    },
  });

  const openCreate = () => {
    setEditing(null);
    setSheetOpen(true);
  };
  const openEdit = (center: Center) => {
    setEditing(center);
    setSheetOpen(true);
  };
  const closeDelete = () => {
    setDeleting(null);
    deleteMutation.reset();
  };

  const items = query.data;

  return (
    <div className="space-y-6">
      <PageHeader title="Centers" description="Physical branches where offline and hybrid classes are held.">
        <Button onClick={openCreate}>
          <Plus aria-hidden="true" />
          Add center
        </Button>
      </PageHeader>

      {query.isPending ? (
        <ListSkeleton label="Loading centers" />
      ) : query.isError ? (
        <LoadError message="Could not load centers." onRetry={() => void query.refetch()} />
      ) : items && items.length === 0 ? (
        <EmptyCatalog
          icon={MapPin}
          title="No centers yet"
          description="Add your first branch so offline batches can be tied to a location."
          actionLabel="Add center"
          onAction={openCreate}
        />
      ) : items ? (
        <div className="animate-in fade-in-0 overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Center</TableHead>
                <TableHead className="hidden md:table-cell">Location</TableHead>
                <TableHead className="hidden lg:table-cell">Phone</TableHead>
                <TableHead className="hidden sm:table-cell">Batches</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-24">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((center) => (
                <TableRow key={center.id}>
                  <TableCell>
                    <div className="min-w-0">
                      <p className="truncate font-medium">{center.name}</p>
                      <p className="truncate font-mono text-xs text-muted-foreground">{center.code}</p>
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">{locationOf(center)}</TableCell>
                  <TableCell className="hidden lg:table-cell">{center.phone ?? "Not set"}</TableCell>
                  <TableCell className="hidden tabular-nums sm:table-cell">{center.batchCount}</TableCell>
                  <TableCell>
                    <ActiveBadge active={center.isActive} />
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEdit(center)}
                        aria-label={`Edit ${center.name}`}
                      >
                        <Pencil aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleting(center)}
                        disabled={center.batchCount > 0}
                        title={center.batchCount > 0 ? "In use by batches. Deactivate it instead." : "Delete"}
                        aria-label={`Delete ${center.name}`}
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
          <CenterPanel
            key={`${editing?.id ?? "new"}-${editing?.updatedAt ?? ""}`}
            center={editing}
            onDone={() => setSheetOpen(false)}
          />
        </SheetContent>
      </Sheet>

      <ConfirmDeleteDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) closeDelete();
        }}
        title={`Delete ${deleting?.name ?? "center"}?`}
        description="This permanently removes the center. Centers that have batches cannot be deleted."
        pending={deleteMutation.isPending}
        error={deleteMutation.isError ? describeError(deleteMutation.error) : null}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting.id);
        }}
      />
    </div>
  );
}
