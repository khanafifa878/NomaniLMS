import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/features/auth/auth-context";
import { ChangePasswordForm } from "./change-password-form";

const roleLabels = {
  ADMIN: "Administrator",
  TEACHER: "Teacher",
  STUDENT: "Student",
} as const;

function ProfileField({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-0.5">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="text-sm">{value}</dd>
    </div>
  );
}

export function AccountPage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Account</h1>
        <p className="text-muted-foreground">Your profile and sign-in settings.</p>
      </div>

      {user.mustChangePassword && (
        <Alert>
          <AlertDescription>You need to choose a new password before you can continue.</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
            <CardDescription>Name and contact details can't be edited here yet.</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="space-y-4">
              <ProfileField label="Name" value={`${user.firstName} ${user.lastName}`} />
              <ProfileField label="Email" value={user.email ?? "Not set"} />
              <ProfileField label="Phone" value={user.phone ?? "Not set"} />
              <ProfileField label="Role" value={roleLabels[user.role]} />
              <ProfileField label="Status" value={user.status === "ACTIVE" ? "Active" : user.status} />
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Change password</CardTitle>
            <CardDescription>Changing it signs you out of your other devices.</CardDescription>
          </CardHeader>
          <CardContent>
            <ChangePasswordForm />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
