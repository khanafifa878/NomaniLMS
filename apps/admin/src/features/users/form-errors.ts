import type { UseFormSetError } from "react-hook-form";
import { ApiError } from "@/lib/api";
import { emptyFormValues } from "./create-user-form";
import type { CreateUserFormValues } from "./create-user-form";

// Shows a server error next to the field it belongs to. Returns a general message
// to show above the form when the error cannot be tied to a field.
export function applyApiError(
  error: unknown,
  values: CreateUserFormValues,
  setError: UseFormSetError<CreateUserFormValues>,
): string | null {
  if (!(error instanceof ApiError)) {
    return "Could not reach the server. Check your connection and try again.";
  }

  if (error.code === "CONFLICT") {
    if (values.email.trim()) setError("email", { message: error.message });
    if (values.phone.trim()) setError("phone", { message: error.message });
    return null;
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

  if (unmatched.length > 0) return unmatched.join(" ");
  return error.details?.length ? null : error.message;
}
