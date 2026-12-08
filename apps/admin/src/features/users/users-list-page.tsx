import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, SearchX, Search, UsersRound, X } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { cn } from "@/lib/utils";
import type { ManagedRole, UserListItem } from "./types";
import { UserStatusBadge } from "./user-status-badge";
import { contactOf, formatDateTime, formatDate, fullNameOf, initialsOf } from "./user-utils";
import { fetchUsers } from "./users-api";

const PAGE_SIZE = 10;

const STATUS_FILTERS = [
  { value: "", label: "All" },
  { value: "ACTIVE", label: "Active" },
  { value: "SUSPENDED", label: "Suspended" },
] as const;

type StatusFilter = (typeof STATUS_FILTERS)[number]["value"];

const roleConfig = {
  STUDENT: {
    title: "Students",
    plural: "students",
    description: "Everyone who has registered or been added as a student.",
    codeLabel: "Student code",
  },
  TEACHER: {
    title: "Teachers",
    plural: "teachers",
    description: "Teaching staff. Teacher accounts are created by administrators.",
    codeLabel: "Employee code",
  },
} as const;

function codeOf(user: UserListItem): string {
  return user.studentProfile?.studentCode ?? user.teacherProfile?.employeeCode ?? "-";
}

function ListSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="divide-y rounded-xl border">
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="flex items-center gap-4 p-4">
          <Skeleton className="size-9 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-56" />
          </div>
          <Skeleton className="hidden h-4 w-24 sm:block" />
        </div>
      ))}
    </div>
  );
}

interface EmptyStateProps {
  filtered: boolean;
  plural: string;
  onClear: () => void;
}

function EmptyState({ filtered, plural, onClear }: EmptyStateProps) {
  const Icon = filtered ? SearchX : UsersRound;
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-14 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-muted">
        <Icon className="size-6 text-muted-foreground" aria-hidden="true" />
      </div>
      <div className="space-y-1">
        <p className="font-medium">{filtered ? `No ${plural} match your search` : `No ${plural} yet`}</p>
        <p className="text-sm text-muted-foreground">
          {filtered
            ? "Try a different name, email or phone number, or clear the filters."
            : `${plural.charAt(0).toUpperCase()}${plural.slice(1)} you add will appear here.`}
        </p>
      </div>
      {filtered && (
        <Button variant="outline" size="sm" onClick={onClear}>
          Clear filters
        </Button>
      )}
    </div>
  );
}

export function UsersListPage({ role }: { role: ManagedRole }) {
  const config = roleConfig[role];
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("");
  const debouncedSearch = useDebouncedValue(search.trim(), 300);

  // The page number belongs to one combination of filters; changing a filter starts again at page 1.
  const filterKey = `${debouncedSearch}|${status}`;
  const [pageState, setPageState] = useState({ key: filterKey, page: 1 });
  const page = pageState.key === filterKey ? pageState.page : 1;
  const goToPage = (next: number) => setPageState({ key: filterKey, page: next });

  const query = useQuery({
    queryKey: ["users", role, { search: debouncedSearch, status, page }],
    queryFn: () => fetchUsers({ role, search: debouncedSearch, status, page, pageSize: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  const data = query.data;
  const isRefreshing = query.isFetching && !query.isPending;
  const hasFilters = search.trim() !== "" || status !== "";

  const clearFilters = () => {
    setSearch("");
    setStatus("");
  };

  const from = data ? (data.pagination.page - 1) * data.pagination.pageSize + 1 : 0;
  const to = data ? Math.min(data.pagination.page * data.pagination.pageSize, data.pagination.total) : 0;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{config.title}</h1>
        <p className="text-muted-foreground">{config.description}</p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, email or phone"
            aria-label={`Search ${config.plural}`}
            className="pl-9 pr-9"
          />
          {search && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-0.5 top-1/2 -translate-y-1/2"
              onClick={() => setSearch("")}
              aria-label="Clear search"
            >
              <X aria-hidden="true" />
            </Button>
          )}
        </div>

        <div className="flex gap-1" role="group" aria-label="Filter by status">
          {STATUS_FILTERS.map((filter) => (
            <Button
              key={filter.value}
              type="button"
              size="sm"
              variant={status === filter.value ? "default" : "outline"}
              aria-pressed={status === filter.value}
              onClick={() => setStatus(filter.value)}
            >
              {filter.label}
            </Button>
          ))}
        </div>
      </div>

      {query.isPending ? (
        <ListSkeleton label={`Loading ${config.plural}`} />
      ) : query.isError && !data ? (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>Could not load {config.plural}. Please try again.</span>
            <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : data && data.items.length === 0 ? (
        <EmptyState filtered={hasFilters} plural={config.plural} onClear={clearFilters} />
      ) : data ? (
        <>
          <div
            className={cn("overflow-hidden rounded-xl border transition-opacity", isRefreshing && "opacity-60")}
            aria-busy={isRefreshing}
          >
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>{config.codeLabel}</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden md:table-cell">Last sign-in</TableHead>
                  <TableHead className="hidden lg:table-cell">Joined</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="size-9">
                          <AvatarFallback>{initialsOf(user)}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{fullNameOf(user)}</p>
                          <p className="truncate text-xs text-muted-foreground">{contactOf(user)}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-sm">{codeOf(user)}</TableCell>
                    <TableCell>
                      <UserStatusBadge status={user.status} />
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{formatDateTime(user.lastLoginAt)}</TableCell>
                    <TableCell className="hidden lg:table-cell">{formatDate(user.createdAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              Showing {from} to {to} of {data.pagination.total} {config.plural}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => goToPage(page - 1)}
              >
                <ChevronLeft aria-hidden="true" />
                Previous
              </Button>
              <span className="text-sm tabular-nums text-muted-foreground">
                Page {data.pagination.page} of {data.pagination.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= data.pagination.totalPages}
                onClick={() => goToPage(page + 1)}
              >
                Next
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
