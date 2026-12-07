import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-context";

export function DashboardPage() {
  const { user, signOut } = useAuth();

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-6 p-6">
      <div className="space-y-1">
        <p className="text-sm text-muted-foreground">Signed in as</p>
        <h1 className="text-2xl font-semibold tracking-tight">
          {user?.firstName} {user?.lastName}
        </h1>
        <p className="text-muted-foreground">
          {user?.email ?? user?.phone} &middot; {user?.role}
        </p>
      </div>
      <div>
        <Button variant="outline" onClick={() => void signOut()}>
          Sign out
        </Button>
      </div>
    </main>
  );
}
