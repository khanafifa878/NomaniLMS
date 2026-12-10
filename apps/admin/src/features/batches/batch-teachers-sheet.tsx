import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { describeError, sideSheetClassName } from "@/features/catalog/catalog-shared";
import { cn } from "@/lib/utils";
import { fetchTeacherOptions, setBatchTeachers } from "./batches-api";
import type { Batch, TeacherOption } from "./types";

type Row = TeacherOption & { inactive?: boolean };

interface PanelProps {
  batch: Batch;
  options: TeacherOption[];
  onDone: () => void;
}

function TeachersPanel({ batch, options, onDone }: PanelProps) {
  const queryClient = useQueryClient();
  const initialIds = batch.teachers.map((teacher) => teacher.id);
  const initialPrimary = batch.teachers.find((teacher) => teacher.isPrimary)?.id ?? null;
  const [selected, setSelected] = useState<string[]>(initialIds);
  const [primary, setPrimary] = useState<string | null>(initialPrimary);

  // Teachers who are already assigned stay listed even if their account is no longer active.
  const rows: Row[] = [
    ...options,
    ...batch.teachers
      .filter((teacher) => !options.some((option) => option.id === teacher.id))
      .map((teacher) => ({
        id: teacher.id,
        name: teacher.name,
        employeeCode: teacher.employeeCode,
        specialization: teacher.specialization,
        inactive: true,
      })),
  ];

  const toggle = (id: string) => {
    if (selected.includes(id)) {
      const remaining = selected.filter((item) => item !== id);
      setSelected(remaining);
      if (primary === id) setPrimary(remaining[0] ?? null);
    } else {
      setSelected([...selected, id]);
      if (primary === null) setPrimary(id);
    }
  };

  const changed =
    selected.length !== initialIds.length ||
    selected.some((id) => !initialIds.includes(id)) ||
    primary !== initialPrimary;

  const mutation = useMutation({
    mutationFn: () =>
      setBatchTeachers(
        batch.id,
        selected.map((id) => ({ teacherId: id, isPrimary: id === primary })),
      ),
    onSuccess: async () => {
      toast.success("Teachers updated");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["batch", batch.id] }),
        queryClient.invalidateQueries({ queryKey: ["batches"] }),
      ]);
      onDone();
    },
  });

  return (
    <>
      <SheetHeader>
        <SheetTitle>Manage teachers</SheetTitle>
        <SheetDescription>
          Choose who teaches {batch.name}, and which one is the primary teacher.
        </SheetDescription>
      </SheetHeader>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pb-4">
        {mutation.isError && (
          <Alert variant="destructive">
            <AlertDescription>{describeError(mutation.error)}</AlertDescription>
          </Alert>
        )}

        {rows.length === 0 ? (
          <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            There are no active teachers yet. Add teachers from the Teachers page first.
          </p>
        ) : (
          rows.map((row) => {
            const isSelected = selected.includes(row.id);
            const initials = row.name
              .split(" ")
              .map((part) => part.charAt(0))
              .slice(0, 2)
              .join("")
              .toUpperCase();

            return (
              <div
                key={row.id}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-3 transition-colors",
                  isSelected && "border-primary/50 bg-primary/5",
                )}
              >
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={isSelected}
                  onChange={() => toggle(row.id)}
                  aria-label={`Assign ${row.name}`}
                />
                <Avatar className="size-9">
                  <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {row.name}
                    {row.inactive && <span className="font-normal text-muted-foreground"> (inactive)</span>}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    <span className="font-mono">{row.employeeCode}</span>
                    {row.specialization ? ` \u00b7 ${row.specialization}` : ""}
                  </p>
                </div>
                <label
                  className={cn(
                    "flex items-center gap-2 text-sm",
                    isSelected ? "cursor-pointer" : "cursor-not-allowed opacity-50",
                  )}
                >
                  <input
                    type="radio"
                    name="primary-teacher"
                    className="size-4 accent-primary"
                    checked={primary === row.id}
                    disabled={!isSelected}
                    onChange={() => setPrimary(row.id)}
                  />
                  Primary
                </label>
              </div>
            );
          })
        )}
      </div>

      <SheetFooter className="border-t sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="button" onClick={() => mutation.mutate()} disabled={!changed || mutation.isPending}>
          {mutation.isPending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
          {mutation.isPending ? "Saving..." : "Save teachers"}
        </Button>
      </SheetFooter>
    </>
  );
}

interface BatchTeachersSheetProps {
  batch: Batch;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function BatchTeachersSheet({ batch, open, onOpenChange }: BatchTeachersSheetProps) {
  const query = useQuery({ queryKey: ["teacher-options"], queryFn: fetchTeacherOptions, enabled: open });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className={sideSheetClassName}>
        {query.isPending ? (
          <>
            <SheetHeader>
              <SheetTitle>Manage teachers</SheetTitle>
              <SheetDescription>Loading teachers...</SheetDescription>
            </SheetHeader>
            <div role="status" aria-label="Loading teachers" className="space-y-3 px-4">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          </>
        ) : query.isError ? (
          <>
            <SheetHeader>
              <SheetTitle>Manage teachers</SheetTitle>
              <SheetDescription>Could not load the teachers.</SheetDescription>
            </SheetHeader>
            <div className="px-4">
              <Button variant="outline" onClick={() => void query.refetch()}>
                Retry
              </Button>
            </div>
          </>
        ) : (
          <TeachersPanel
            key={`${batch.id}-${batch.updatedAt}`}
            batch={batch}
            options={query.data}
            onDone={() => onOpenChange(false)}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}
