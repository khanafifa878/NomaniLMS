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
import { ApiError } from "@/lib/api";
import { TemporaryPasswordCard } from "./temporary-password-card";
import type { ManagedRole, UserDetail } from "./types";
import { changeUserStatus, resetUserPassword } from "./user-detail-api";
import { fullNameOf } from "./user-utils";

interface UserDialogProps {
  user: UserDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function useRefreshUser(role: ManagedRole, id: string) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["user", id] }),
      queryClient.invalidateQueries({ queryKey: ["users", role] }),
      queryClient.invalidateQueries({ queryKey: ["user-count"] }),
    ]);
}

function errorMessage(error: unknown): string {
  return error instanceof ApiError
    ? error.message
    : "Could not reach the server. Check your connection and try again.";
}

export function StatusDialog({ user, open, onOpenChange }: UserDialogProps) {
  const refresh = useRefreshUser(user.role as ManagedRole, user.id);
  const [reason, setReason] = useState("");
  const suspending = user.status !== "SUSPENDED";
  const target = suspending ? "SUSPENDED" : "ACTIVE";
  const name = fullNameOf(user);

  const mutation = useMutation({
    mutationFn: (next: "ACTIVE" | "SUSPENDED") =>
      changeUserStatus(user.id, next, next === "SUSPENDED" ? reason.trim() : undefined),
    onSuccess: (_updated, next) => {
      onOpenChange(false);
      toast.success(next === "SUSPENDED" ? `${name} was suspended` : `${name} was reactivated`);
      void refresh();
    },
  });

  const handleOpenChange = (next: boolean) => {
    if (mutation.isPending) return;
    if (!next) {
      setReason("");
      mutation.reset();
    }
    onOpenChange(next);
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{suspending ? `Suspend ${name}?` : `Reactivate ${name}?`}</AlertDialogTitle>
          <AlertDialogDescription>
            {suspending
              ? "They will be signed out of every device right away and cannot sign in until you reactivate the account. Their records are kept."
              : "They will be able to sign in again with their existing password."}
          </AlertDialogDescription>
        </AlertDialogHeader>

        {suspending && (
          <div className="space-y-2">
            <Label htmlFor="suspend-reason">
              Reason <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Textarea
              id="suspend-reason"
              rows={3}
              maxLength={300}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Recorded in the audit log"
            />
          </div>
        )}

        {mutation.isError && (
          <Alert variant="destructive">
            <AlertDescription>{errorMessage(mutation.error)}</AlertDescription>
          </Alert>
        )}

        <AlertDialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button
            variant={suspending ? "destructive" : "default"}
            onClick={() => mutation.mutate(target)}
            disabled={mutation.isPending}
          >
            {mutation.isPending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
            {suspending ? "Suspend account" : "Reactivate account"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function ResetPasswordDialog({ user, open, onOpenChange }: UserDialogProps) {
  const refresh = useRefreshUser(user.role as ManagedRole, user.id);
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(null);
  const name = fullNameOf(user);

  const mutation = useMutation({
    mutationFn: () => resetUserPassword(user.id),
    onSuccess: (password) => {
      setTemporaryPassword(password);
      void refresh();
    },
  });

  // Closing the dialog discards the one-time password.
  const handleOpenChange = (next: boolean) => {
    if (mutation.isPending) return;
    if (!next) {
      setTemporaryPassword(null);
      mutation.reset();
    }
    onOpenChange(next);
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        {temporaryPassword ? (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>Password reset</AlertDialogTitle>
              <AlertDialogDescription>
                {name} was signed out everywhere. Give them this temporary password.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <TemporaryPasswordCard password={temporaryPassword} />
            <AlertDialogFooter>
              <Button onClick={() => handleOpenChange(false)}>Done</Button>
            </AlertDialogFooter>
          </>
        ) : (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle>Reset password for {name}?</AlertDialogTitle>
              <AlertDialogDescription>
                A new temporary password will be generated and the current one stops working
                immediately. They will be signed out of every device and must choose a new password at
                their next sign-in.
              </AlertDialogDescription>
            </AlertDialogHeader>

            {mutation.isError && (
              <Alert variant="destructive">
                <AlertDescription>{errorMessage(mutation.error)}</AlertDescription>
              </Alert>
            )}

            <AlertDialogFooter>
              <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={mutation.isPending}>
                Cancel
              </Button>
              <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>
                {mutation.isPending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
                Reset password
              </Button>
            </AlertDialogFooter>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}
