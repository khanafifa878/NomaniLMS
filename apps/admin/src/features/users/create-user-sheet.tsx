import { useState } from "react";
import type { ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { CircleCheck, LoaderCircle } from "lucide-react";
import { FormProvider, useForm } from "react-hook-form";
import { CopyButton } from "@/components/copy-button";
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
import { createUser } from "./create-user-api";
import type { CreateUserResult } from "./create-user-api";
import { buildCreatePayload, createUserFormSchema, emptyFormValues } from "./create-user-form";
import type { CreateUserFormValues } from "./create-user-form";
import { applyApiError } from "./form-errors";
import { userSheetClassName } from "./sheet-class";
import { TemporaryPasswordCard } from "./temporary-password-card";
import type { ManagedRole } from "./types";
import { UserFormFields } from "./user-form-fields";
import { contactOf, fullNameOf } from "./user-utils";

const roleCopy = {
  STUDENT: {
    title: "Add student",
    description: "Create a student account. A temporary password is generated for the first sign-in.",
    codeLabel: "Student code",
  },
  TEACHER: {
    title: "Add teacher",
    description: "Create a teacher account. A temporary password is generated for the first sign-in.",
    codeLabel: "Employee code",
  },
} as const;

function CredentialRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="px-4 py-3">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="truncate text-sm font-medium">{children}</dd>
    </div>
  );
}

interface CredentialsViewProps {
  role: ManagedRole;
  result: CreateUserResult;
  onAddAnother: () => void;
  onDone: () => void;
}

function CredentialsView({ role, result, onAddAnother, onDone }: CredentialsViewProps) {
  const { user, temporaryPassword } = result;
  const name = fullNameOf(user);
  const login = contactOf(user);
  const code = user.studentProfile?.studentCode ?? user.teacherProfile?.employeeCode ?? "";

  const message = [
    "Nomani Institute",
    `Name: ${name}`,
    `Login: ${login}`,
    `Temporary password: ${temporaryPassword}`,
    "Please sign in and change your password right away.",
  ].join("\n");

  return (
    <>
      <SheetHeader>
        <div className="mb-2 flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
          <CircleCheck className="size-6" aria-hidden="true" />
        </div>
        <SheetTitle>Account created</SheetTitle>
        <SheetDescription>{name} can sign in with the details below.</SheetDescription>
      </SheetHeader>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 pb-4">
        <dl className="divide-y rounded-xl border">
          <CredentialRow label="Name">{name}</CredentialRow>
          <CredentialRow label={roleCopy[role].codeLabel}>
            <span className="font-mono">{code}</span>
          </CredentialRow>
          <div className="flex items-center justify-between gap-2 pr-2">
            <CredentialRow label="Login">{login}</CredentialRow>
            <CopyButton value={login} label="login" />
          </div>
        </dl>

        <TemporaryPasswordCard password={temporaryPassword} />

        <CopyButton value={message} label="login details">
          Copy login details
        </CopyButton>
      </div>

      <SheetFooter className="border-t sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onAddAnother}>
          Add another
        </Button>
        <Button type="button" onClick={onDone}>
          Done
        </Button>
      </SheetFooter>
    </>
  );
}

interface PanelProps {
  role: ManagedRole;
  onDone: () => void;
}

// The panel owns the form and the one-time password. It unmounts when the sheet closes,
// which discards both.
function CreateUserPanel({ role, onDone }: PanelProps) {
  const copy = roleCopy[role];
  const queryClient = useQueryClient();
  const [result, setResult] = useState<CreateUserResult | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const methods = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserFormSchema),
    defaultValues: emptyFormValues,
  });
  const { handleSubmit, reset, setError, formState: { isSubmitting } } = methods;

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const created = await createUser(buildCreatePayload(role, values));
      setResult(created);
      void queryClient.invalidateQueries({ queryKey: ["users", role] });
      void queryClient.invalidateQueries({ queryKey: ["user-count"] });
    } catch (error) {
      setFormError(applyApiError(error, values, setError));
    }
  });

  if (result) {
    return (
      <CredentialsView
        role={role}
        result={result}
        onAddAnother={() => {
          reset(emptyFormValues);
          setResult(null);
        }}
        onDone={onDone}
      />
    );
  }

  return (
    <>
      <SheetHeader>
        <SheetTitle>{copy.title}</SheetTitle>
        <SheetDescription>{copy.description}</SheetDescription>
      </SheetHeader>

      <FormProvider {...methods}>
        <form
          id="create-user-form"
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
        <Button type="submit" form="create-user-form" disabled={isSubmitting}>
          {isSubmitting && <LoaderCircle className="animate-spin" aria-hidden="true" />}
          {isSubmitting ? "Creating..." : "Create account"}
        </Button>
      </SheetFooter>
    </>
  );
}

interface CreateUserSheetProps {
  role: ManagedRole;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateUserSheet({ role, open, onOpenChange }: CreateUserSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className={userSheetClassName}>
        <CreateUserPanel role={role} onDone={() => onOpenChange(false)} />
      </SheetContent>
    </Sheet>
  );
}
