import type { ReactNode } from "react";
import { useFormContext } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { maxBirthDate } from "./create-user-form";
import type { CreateUserFormValues } from "./create-user-form";
import type { ManagedRole } from "./types";

const GENDER_OPTIONS = [
  { value: "MALE", label: "Male" },
  { value: "FEMALE", label: "Female" },
  { value: "OTHER", label: "Other" },
] as const;

interface FieldProps {
  id: string;
  label: string;
  error?: string;
  optional?: boolean;
  className?: string;
  children: ReactNode;
}

function Field({ id, label, error, optional, className, children }: FieldProps) {
  return (
    <div className={cn("space-y-2", className)}>
      <Label htmlFor={id}>
        {label}
        {optional && <span className="font-normal text-muted-foreground"> (optional)</span>}
      </Label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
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

// Must be rendered inside a react-hook-form FormProvider.
export function UserFormFields({ role }: { role: ManagedRole }) {
  const {
    register,
    setValue,
    watch,
    formState: { errors },
  } = useFormContext<CreateUserFormValues>();

  const gender = watch("gender");

  const field = (name: keyof CreateUserFormValues) => ({
    id: name,
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `${name}-error` : undefined,
    ...register(name),
  });

  return (
    <>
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
        <FormSection title="Student details" hint="Optional. You can complete these later.">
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
        <FormSection title="Teacher details" hint="Optional. You can complete these later.">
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
    </>
  );
}
