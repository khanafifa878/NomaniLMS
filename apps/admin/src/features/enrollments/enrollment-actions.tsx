import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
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
import { changeEnrollmentStatus } from "./enrollments-api";
import type { Enrollment, EnrollmentStatus } from "./types";
import { useRefreshEnrollments } from "./use-refresh-enrollments";

export const ENROLLMENT_ACTIONS = {
  confirm: {
    to: "ACTIVE",
    title: "Confirm",
    body: "This marks the fee as received. The student is then fully enrolled.",
    confirm: "Confirm enrollment",
    success: "Enrollment confirmed",
    destructive: false,
  },
  complete: {
    to: "COMPLETED",
    title: "Complete",
    body: "This marks the enrollment as finished. It cannot be undone.",
    confirm: "Mark completed",
    success: "Enrollment completed",
    destructive: false,
  },
  cancel: {
    to: "CANCELLED",
    title: "Cancel",
    body: "The seat is released. The student can be enrolled again later.",
    confirm: "Cancel enrollment",
    success: "Enrollment cancelled",
    destructive: true,
  },
} as const satisfies Record<string, { to: EnrollmentStatus; [key: string]: unknown }>;

export type EnrollmentActionKey = keyof typeof ENROLLMENT_ACTIONS;

interface EnrollmentActionDialogProps {
  enrollment: Enrollment;
  action: EnrollmentActionKey | null;
  onClose: () => void;
}

export function EnrollmentActionDialog({ enrollment, action, onClose }: EnrollmentActionDialogProps) {
  const refresh = useRefreshEnrollments();
  const [reason, setReason] = useState("");
  const config = action ? ENROLLMENT_ACTIONS[action] : null;

  const mutation = useMutation({
    mutationFn: (to: EnrollmentStatus) =>
      changeEnrollmentStatus(enrollment.id, to, to === "CANCELLED" ? reason : undefined),
    onSuccess: async () => {
      toast.success(config?.success ?? "Enrollment updated");
      setReason("");
      onClose();
      await refresh();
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
            {config?.title} the enrollment of {enrollment.student.name}?
          </AlertDialogTitle>
          <AlertDialogDescription>{config?.body}</AlertDialogDescription>
        </AlertDialogHeader>

        {action === "cancel" && (
          <div className="space-y-3">
            {enrollment.status === "ACTIVE" && (
              <Alert>
                <AlertDescription>
                  If the fee was already received, any refund is handled outside this system.
                </AlertDescription>
              </Alert>
            )}
            <div className="space-y-2">
              <Label htmlFor="enrollment-cancel-reason">
                Reason <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <Textarea
                id="enrollment-cancel-reason"
                rows={3}
                maxLength={300}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Recorded with the enrollment"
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
