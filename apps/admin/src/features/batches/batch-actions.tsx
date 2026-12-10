import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { describeError } from "@/features/catalog/catalog-shared";
import { changeBatchStatus } from "./batches-api";
import type { Batch, BatchStatus } from "./types";

export const BATCH_ACTIONS = {
  start: {
    to: "ONGOING",
    title: "Start",
    body: "Mark this batch as ongoing. Enrollment stays as it is until you close it.",
    confirm: "Start batch",
    success: "Batch started",
    destructive: false,
  },
  complete: {
    to: "COMPLETED",
    title: "Complete",
    body: "Mark this batch as finished. Enrollment closes and the batch can no longer be edited.",
    confirm: "Complete batch",
    success: "Batch completed",
    destructive: false,
  },
  cancel: {
    to: "CANCELLED",
    title: "Cancel",
    body: "The batch will not run. Enrollment closes, and you can reopen it later.",
    confirm: "Cancel batch",
    success: "Batch cancelled",
    destructive: true,
  },
  reopen: {
    to: "UPCOMING",
    title: "Reopen",
    body: "The batch returns to upcoming. Enrollment stays closed until you open it again.",
    confirm: "Reopen batch",
    success: "Batch reopened",
    destructive: false,
  },
} as const satisfies Record<string, { to: BatchStatus; [key: string]: unknown }>;

export type BatchActionKey = keyof typeof BATCH_ACTIONS;

interface BatchActionDialogProps {
  batch: Batch;
  action: BatchActionKey | null;
  onClose: () => void;
}

export function BatchActionDialog({ batch, action, onClose }: BatchActionDialogProps) {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState("");
  const config = action ? BATCH_ACTIONS[action] : null;

  const mutation = useMutation({
    mutationFn: (to: BatchStatus) => changeBatchStatus(batch.id, to, to === "CANCELLED" ? reason : undefined),
    onSuccess: async () => {
      toast.success(config?.success ?? "Batch updated");
      setReason("");
      onClose();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["batch", batch.id] }),
        queryClient.invalidateQueries({ queryKey: ["batches"] }),
      ]);
    },
  });

  const close = () => {
    if (mutation.isPending) return;
    setReason("");
    mutation.reset();
    onClose();
  };

  return (
    <AlertDialog open={config !== null} onOpenChange={(open) => !open && close()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {config?.title} {batch.name}?
          </AlertDialogTitle>
          <AlertDialogDescription>{config?.body}</AlertDialogDescription>
        </AlertDialogHeader>

        {action === "cancel" && (
          <div className="space-y-3">
            {batch.enrolledCount > 0 && (
              <Alert>
                <AlertDescription>
                  {batch.enrolledCount} {batch.enrolledCount === 1 ? "student is" : "students are"} enrolled.
                  Their enrollments are not changed automatically.
                </AlertDescription>
              </Alert>
            )}
            <div className="space-y-2">
              <Label htmlFor="cancel-reason">
                Reason <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <Textarea
                id="cancel-reason"
                rows={3}
                maxLength={300}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Recorded in the audit log"
              />
            </div>
          </div>
        )}

        {mutation.isError && (
          <Alert variant="destructive">
            <AlertDescription>{describeError(mutation.error)}</AlertDescription>
          </Alert>
        )}

        <AlertDialogFooter>
          <Button variant="outline" onClick={close} disabled={mutation.isPending}>
            Keep as is
          </Button>
          <Button
            variant={config?.destructive ? "destructive" : "default"}
            onClick={() => config && mutation.mutate(config.to)}
            disabled={mutation.isPending}
          >
            {mutation.isPending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
            {config?.confirm}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
