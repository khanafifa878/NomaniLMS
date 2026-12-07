import { useQuery } from "@tanstack/react-query";
import { GraduationCap, ShieldAlert, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/features/auth/auth-context";
import { api } from "@/lib/api";

interface StatCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  filter: string;
}

function StatCard({ title, description, icon: Icon, filter }: StatCardProps) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["user-count", filter],
    queryFn: async () => {
      const result = await api.get<{ pagination: { total: number } }>(
        `/admin/users?pageSize=1&${filter}`,
      );
      return result.pagination.total;
    },
  });

  return (
    <Card>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
        </div>
        {isPending ? (
          <Skeleton className="h-9 w-16" />
        ) : isError ? (
          <Button variant="outline" size="sm" onClick={() => void refetch()}>
            Could not load. Retry
          </Button>
        ) : (
          <p className="text-3xl font-semibold tabular-nums">{data}</p>
        )}
        <p className="text-xs text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );
}

export function DashboardPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Assalamu alaikum, {user?.firstName}</h1>
        <p className="text-muted-foreground">Here is where the institute stands.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title="Students"
          description="Registered student accounts"
          icon={GraduationCap}
          filter="role=STUDENT"
        />
        <StatCard
          title="Teachers"
          description="Teacher accounts created by admins"
          icon={Users}
          filter="role=TEACHER"
        />
        <StatCard
          title="Suspended"
          description="Accounts currently blocked from signing in"
          icon={ShieldAlert}
          filter="status=SUSPENDED"
        />
      </div>
    </div>
  );
}
