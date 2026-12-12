import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ClipboardList, Plus, Search, SearchX, X } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { PaginationBar } from "@/components/pagination-bar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatFee } from "@/features/courses/course-utils";
import { formatDate } from "@/features/users/user-utils";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { cn } from "@/lib/utils";
import { EnrollStudentSheet } from "./enroll-student-sheet";
import { EnrollmentDetailsSheet } from "./enrollment-details-sheet";
import { EnrollmentStatusBadge } from "./enrollment-status-badge";
import { ENROLLMENT_STATUS_OPTIONS } from "./enrollment-utils";
import { fetchEnrollmentSummary, fetchEnrollments } from "./enrollments-api";
import type { EnrollmentStatus } from "./types";

const PAGE_SIZE = 10;

type StatusFilter = "" | EnrollmentStatus;

function ListSkeleton() {
  return (
    <div role="status" aria-label="Loading enrollments" className="divide-y rounded-xl border bg-card">
      {Array.from({ length: 5 }, (_, index) => (
        <div key={index} className="flex items-center gap-4 p-4">
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-3 w-32" />
          </div>
          <Skeleton className="hidden h-4 w-28 sm:block" />
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function EnrollmentsListPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("");
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const debouncedSearch = useDebouncedValue(search.trim(), 300);

  // The page number belongs to one combination of filters; changing a filter starts again at page 1.
  const filterKey = `${debouncedSearch}|${status}`;
  const [pageState, setPageState] = useState({ key: filterKey, page: 1 });
  const page = pageState.key === filterKey ? pageState.page : 1;

  const summaryQuery = useQuery({ queryKey: ["enrollments", "summary"], queryFn: fetchEnrollmentSummary });

  const query = useQuery({
    queryKey: ["enrollments", { search: debouncedSearch, status, page }],
    queryFn: () =>
      fetchEnrollments({ search: debouncedSearch, status, batchId: "", studentId: "", page, pageSize: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  const data = query.data;
  const summary = summaryQuery.data;
  const isRefreshing = query.isFetching && !query.isPending;
  const hasFilters = search.trim() !== "" || status !== "";
  const totalCount = summary ? Object.values(summary).reduce((sum, value) => sum + value, 0) : null;

  const tabs: { value: StatusFilter; label: string; count: number | null }[] = [
    { value: "", label: "All", count: totalCount },
    ...ENROLLMENT_STATUS_OPTIONS.map((option) => ({
      value: option.value,
      label: option.label,
      count: summary ? summary[option.value] : null,
    })),
  ];

  const clearFilters = () => {
    setSearch("");
    setStatus("");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Enrollments"
        description="Who is enrolled where. Pending enrollments are waiting for the fee to be received."
      >
        <Button onClick={() => setEnrollOpen(true)}>
          <Plus aria-hidden="true" />
          Enroll student
        </Button>
      </PageHeader>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by student, batch or course"
            aria-label="Search enrollments"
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

        <div role="group" aria-label="Filter by status" className="inline-flex flex-wrap self-start rounded-lg bg-muted p-1">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              aria-pressed={status === tab.value}
              onClick={() => setStatus(tab.value)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                status === tab.value
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
              {tab.count !== null && (
                <span className="ml-1.5 text-xs tabular-nums text-muted-foreground">{tab.count}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {query.isPending ? (
        <ListSkeleton />
      ) : query.isError && !data ? (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>Could not load enrollments. Please try again.</span>
            <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : data && data.items.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed bg-card px-6 py-14 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-muted">
            {hasFilters ? (
              <SearchX className="size-6 text-muted-foreground" aria-hidden="true" />
            ) : (
              <ClipboardList className="size-6 text-muted-foreground" aria-hidden="true" />
            )}
          </div>
          <div className="space-y-1">
            <p className="font-medium">{hasFilters ? "No enrollments match your filters" : "No enrollments yet"}</p>
            <p className="text-sm text-muted-foreground">
              {hasFilters
                ? "Try a different search, or clear the filters."
                : "Enroll the first student into a batch to see it here."}
            </p>
          </div>
          {hasFilters ? (
            <Button variant="outline" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : (
            <Button size="sm" onClick={() => setEnrollOpen(true)}>
              <Plus aria-hidden="true" />
              Enroll student
            </Button>
          )}
        </div>
      ) : data ? (
        <>
          <div
            className={cn(
              "animate-in fade-in-0 overflow-hidden rounded-xl border bg-card transition-opacity",
              isRefreshing && "opacity-60",
            )}
            aria-busy={isRefreshing}
          >
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead>Student</TableHead>
                  <TableHead className="hidden md:table-cell">Batch</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payable</TableHead>
                  <TableHead className="hidden lg:table-cell">Enrolled</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((enrollment) => (
                  <TableRow key={enrollment.id}>
                    <TableCell>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => setSelectedId(enrollment.id)}
                          className="block max-w-full truncate text-left font-medium hover:underline"
                        >
                          {enrollment.student.name}
                        </button>
                        <p className="truncate font-mono text-xs text-muted-foreground">
                          {enrollment.student.studentCode}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <p className="truncate">{enrollment.batch.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{enrollment.batch.course.title}</p>
                    </TableCell>
                    <TableCell>
                      <EnrollmentStatusBadge status={enrollment.status} />
                    </TableCell>
                    <TableCell className="tabular-nums">{formatFee(enrollment.netPaise)}</TableCell>
                    <TableCell className="hidden lg:table-cell">{formatDate(enrollment.enrolledAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <PaginationBar
            page={data.pagination.page}
            totalPages={data.pagination.totalPages}
            total={data.pagination.total}
            pageSize={data.pagination.pageSize}
            noun="enrollments"
            onPageChange={(next) => setPageState({ key: filterKey, page: next })}
          />
        </>
      ) : null}

      <EnrollStudentSheet open={enrollOpen} onOpenChange={setEnrollOpen} />
      <EnrollmentDetailsSheet enrollmentId={selectedId} onClose={() => setSelectedId(null)} />
    </div>
  );
}
