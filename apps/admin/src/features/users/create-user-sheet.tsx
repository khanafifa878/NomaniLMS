import { useState } from "react";
import type { ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { CircleCheck, Eye, EyeOff, LoaderCircle, TriangleAlert } from "lucide-react";
import { useForm } from "react-hook-form";
import { CopyButton } from "@/components/copy-button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { createUser } from "./create-user-api";
import type { CreateUserResult } from "./create-user-api";
import {
  buildCreatePayload,
  createUserFormSchema,
  emptyFormValues,
  maxBirthDate,
} from "./create-user-form";
import type { CreateUserFormValues } from "./create-user-form";
import type { ManagedRole } from "./types";
import { contactOf, fullNameOf } from "./user-utils";

const roleCopy = {
  STUDENT: {
    title: "Add student",
    description: "Create a student account. A temporary password is generated for the first sign-in.",
    sectionTitle: "Student details",
    codeLabel: "Student code",
  },
  TEACHER: {
    title: "Add teacher",
    description: "Create a teacher account. A temporary password is generated for the first sign-in.",
    sectionTitle: "Teacher details",
    codeLabel: "Employee code",
  },
} as const;

const GENDER_OPTIONS = [
  { value: "MALE", label: "Male" },
  { value: "FEMALE", label: "Female" },
  { value: "OTHER", label: "Other" },
] as const;

interface FieldProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  className?: string;
  children: ReactNode;
}

function Field({ id, label, error, hint, optional, className, children }: FieldProps) {
  return (
    <div className={cn("space-y-2", className)}>
      <Label htmlFor={id}>
        {label}
        {optional && <span className="font-normal text-muted-foreground"> (optional)</span>}
      </Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

function FormSection({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <div className="space-y-0.5">
        <h3 className="text-sm font-semibold">{title}</h3>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function CredentialRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3">
      <div className="min-w-0 space-y-0.5">
        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
        <dd className="truncate text-sm font-medium">{children}</dd>
      </div>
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
  const [revealed, setRevealed] = useState(false);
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

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4">
        <dl className="divide-y rounded-xl border">
          <CredentialRow label="Name">{name}</CredentialRow>
          <CredentialRow label={roleCopy[role].codeLabel}>
            <span className="font-mono">{code}</span>
          </CredentialRow>
          <div className="flex items-center justify-between gap-2 pr-2">
            <CredentialRow label="Login">{login}</CredentialRow>
            <CopyButton value={login} label="login" />
          </div>
          <div className="flex items-center justify-between gap-2 pr-2">
            <CredentialRow label="Temporary password">
              <span className="font-mono tracking-wider">
                {revealed ? temporaryPassword : "\u2022".repeat(temporaryPassword.length)}
              </span>
            </CredentialRow>
            <div className="flex shrink-0">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setRevealed((current) => !current)}
                aria-label={revealed ? "Hide password" : "Show password"}
              >
                {revealed ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
              </Button>
              <CopyButton value={temporaryPassword} label="password" />
            </div>
          </div>
        </dl>

        <div
          role="note"
          className="flex gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-200"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>
            Save this password now. It is shown only once and cannot be viewed again. The user will be
            asked to choose their own password at first sign-in.
          </p>
        </div>

        <CopyButton value={message} label="login details">
          Copy login details
        </CopyButton>
      </div>

      <SheetFooter className="sm:flex-row sm:justify-end">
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

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserFormSchema),
    defaultValues: emptyFormValues,
  });

  const gender = watch("gender");

  const field = (name: keyof CreateUserFormValues) => ({
    id: name,
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
    ...register(name),
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const created = await createUser(buildCreatePayload(role, values));
      setResult(created);
      void queryClient.invalidateQueries({ queryKey: ["users", role] });
      void queryClient.invalidateQueries({ queryKey: ["user-count"] });
    } catch (error) {
      if (!(error instanceof ApiError)) {
        setFormError("Could not reach the server. Check your connection and try again.");
        return;
      }
      if (error.code === "CONFLICT") {
        if (values.email.trim()) setError("email", { message: error.message });
        if (values.phone.trim()) setError("phone", { message: error.message });
        return;
      }
      const unmatched: string[] = [];
      for (const detail of error.details ?? []) {
        const name = detail.path.replace(/^profile\./, "");
        if (name in emptyFormValues) {
          setError(name as keyof CreateUserFormValues, { message: detail.message });
        } else {
          unmatched.push(detail.message);
        }
      }
      if (unmatched.length > 0 || !error.details?.length) {
        setFormError(unmatched.length > 0 ? unmatched.join(" ") : error.message);
      }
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

        <FormSection title="Basic details" hint="Provide an email, a phone number, or both.">
          <Field id="firstName" label="First name" error={errors.firstName?.message}>
            <Input autoComplete="off" autoFocus {...field("firstName")} />
          </Field>
          <Field id="lastName" label="Last name" error={errors.lastName?.message}>
            <Input autoComplete="off" {...field("lastName")} />
          </Field>
          <Field id="email" label="Email" error={errors.email?.message}>
            <Input type="email" autoComplete="off" {...field("email")} />
          </Field>
          <Field id="phone" label="Phone number" error={errors.phone?.message}>
            <Input type="tel" autoComplete="off" placeholder="e.g. 9876543210" {...field("phone")} />
          </Field>
        </FormSection>

        <Separator />

        {role === "STUDENT" ? (
          <FormSection title={copy.sectionTitle} hint="Optional. You can complete these later.">
            <Field id="dateOfBirth" label="Date of birth" optional error={errors.dateOfBirth?.message}>
              <Input type="date" max={maxBirthDate} {...field("dateOfBirth")} />
            </Field>
            <div className="space-y-2">
              <Label id="gender-label">
                Gender <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <div
                role="radiogroup"
                aria-labelledby="gender-label"
                className="inline-flex rounded-lg bg-muted p-1"
              >
                {GENDER_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={gender === option.value}
                    onClick={() =>
                      setValue("gender", gender === option.value ? "" : option.value, {
                        shouldDirty: true,
                      })
                    }
                    className={cn(
                      "rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      gender === option.value
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
            <Field id="guardianName" label="Guardian name" optional error={errors.guardianName?.message}>
              <Input autoComplete="off" {...field("guardianName")} />
            </Field>
            <Field id="guardianPhone" label="Guardian phone" optional error={errors.guardianPhone?.message}>
              <Input type="tel" autoComplete="off" {...field("guardianPhone")} />
            </Field>
            <Field
              id="addressLine"
              label="Address"
              optional
              className="sm:col-span-2"
              error={errors.addressLine?.message}
            >
              <Input autoComplete="off" {...field("addressLine")} />
            </Field>
            <Field id="city" label="City" optional error={errors.city?.message}>
              <Input autoComplete="off" {...field("city")} />
            </Field>
            <Field id="state" label="State" optional error={errors.state?.message}>
              <Input autoComplete="off" {...field("state")} />
            </Field>
            <Field id="postalCode" label="Postal code" optional error={errors.postalCode?.message}>
              <Input autoComplete="off" inputMode="numeric" {...field("postalCode")} />
            </Field>
          </FormSection>
        ) : (
          <FormSection title={copy.sectionTitle} hint="Optional. You can complete these later.">
            <Field id="qualification" label="Qualification" optional error={errors.qualification?.message}>
              <Input autoComplete="off" {...field("qualification")} />
            </Field>
            <Field id="specialization" label="Specialization" optional error={errors.specialization?.message}>
              <Input autoComplete="off" {...field("specialization")} />
            </Field>
            <Field
              id="experienceYears"
              label="Years of experience"
              optional
              error={errors.experienceYears?.message}
            >
              <Input inputMode="numeric" autoComplete="off" {...field("experienceYears")} />
            </Field>
            <Field id="joinedOn" label="Joined on" optional error={errors.joinedOn?.message}>
              <Input type="date" {...field("joinedOn")} />
            </Field>
            <Field id="bio" label="Short bio" optional className="sm:col-span-2" error={errors.bio?.message}>
              <Textarea rows={4} {...field("bio")} />
            </Field>
          </FormSection>
        )}
      </form>

      <SheetFooter className="sm:flex-row sm:justify-end">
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
      <SheetContent className="w-full overflow-hidden sm:w-[max(40vw,28rem)]! sm:max-w-none! sm:rounded-l-[10px]! sm:rounded-r-none!">
        <CreateUserPanel role={role} onDone={() => onOpenChange(false)} />
      </SheetContent>
    </Sheet>
  );
}
