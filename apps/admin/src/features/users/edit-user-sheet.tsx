import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { createUserFormSchema } from "./create-user-form";
import type { CreateUserFormValues } from "./create-user-form";
import { buildUpdatePayload, toFormValues } from "./edit-user-form";
import { applyApiError } from "./form-errors";
import { userSheetClassName } from "./sheet-class";
import type { ManagedRole, UserDetail } from "./types";
import { updateUser } from "./user-detail-api";
import { UserFormFields } from "./user-form-fields";
import { fullNameOf } from "./user-utils";

interface PanelProps {
  role: ManagedRole;
  user: UserDetail;
  onDone: () => void;
}

function EditUserPanel({ role, user, onDone }: PanelProps) {
  const queryClient = useQueryClient();
  const [initial] = useState(() => toFormValues(user));
  const [formError, setFormError] = useState<string | null>(null);

  const methods = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserFormSchema),
    defaultValues: initial,
  });
  const { handleSubmit, setError, formState: { isDirty, isSubmitting } } = methods;

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await updateUser(user.id, buildUpdatePayload(role, values));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["user", user.id] }),
        queryClient.invalidateQueries({ queryKey: ["users", role] }),
      ]);
      toast.success("Details saved");
      onDone();
    } catch (error) {
      // Only flag the email or phone number if this edit changed it.
      const changed: CreateUserFormValues = {
        ...values,
        email: values.email === initial.email ? "" : values.email,
        phone: values.phone === initial.phone ? "" : values.phone,
      };
      setFormError(applyApiError(error, changed, setError));
    }
  });

  return (
    <>
      <SheetHeader>
        <SheetTitle>Edit {role === "STUDENT" ? "student" : "teacher"}</SheetTitle>
        <SheetDescription>
          Update the details for {fullNameOf(user)}. Changes apply as soon as you save.
        </SheetDescription>
      </SheetHeader>

      <FormProvider {...methods}>
        <form
          id="edit-user-form"
          onSubmit={onSubmit}
          noValidate
          className="min-h-0 flex-1 space-y-6 overflow-y-auto px-4 pb-4"
        >
          {formError && (
            <Alert variant="destructive">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}
          <UserFormFields role={role} />
        </form>
      </FormProvider>

      <SheetFooter className="border-t sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" form="edit-user-form" disabled={!isDirty || isSubmitting}>
          {isSubmitting && <LoaderCircle className="animate-spin" aria-hidden="true" />}
          {isSubmitting ? "Saving..." : "Save changes"}
        </Button>
      </SheetFooter>
    </>
  );
}

interface EditUserSheetProps {
  role: ManagedRole;
  user: UserDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditUserSheet({ role, user, open, onOpenChange }: EditUserSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className={userSheetClassName}>
        {/* A new key whenever the saved data changes, so the form always starts from fresh values. */}
        <EditUserPanel key={user.updatedAt} role={role} user={user} onDone={() => onOpenChange(false)} />
      </SheetContent>
    </Sheet>
  );
}
