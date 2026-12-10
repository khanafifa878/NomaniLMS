import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { CalendarRange, Plus, Search, SearchX, X } from "lucide-react";
import { Link } from "react-router";
import { NativeSelect } from "@/components/native-select";
import { PageHeader } from "@/components/page-header";
import { PaginationBar } from "@/components/pagination-bar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fetchCourses } from "@/features/courses/courses-api";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { cn } from "@/lib/utils";
import { BatchFormSheet } from "./batch-form-sheet";
import { BatchStatusBadge } from "./batch-status-badge";
import { formatDateRange, modeLabel, seatsLabel } from "./batch-utils";
import { fetchBatches } from "./batches-api";

const PAGE_SIZE = 10;

const STATUS_FILTERS = [
  { value: "", label: "All" },
  { value: "UPCOMING", label: "Upcoming" },
  { value: "ONGOING", label: "Ongoing" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
] as const;

type StatusFilter = (typeof STATUS_FILTERS)[number]["value"];

function ListSkeleton() {
  return (
    <div role="status" aria-label="Loading batches" className="divide-y rounded-xl border bg-card">
      {Array.from({ length: 5 }, (_, index) => (
        <div key={index} className="flex items-center gap-4 p-4">
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-52" />
            <Skeleton className="h-3 w-36" />
          </div>
          <Skeleton className="hidden h-4 w-24 sm:block" />
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function BatchesListPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("");
  const [courseId, setCourseId] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const debouncedSearch = useDebouncedValue(search.trim(), 300);

  // The page number belongs to one combination of filters; changing a filter starts again at page 1.
  const filterKey = `${debouncedSearch}|${status}|${courseId}`;
  const [pageState, setPageState] = useState({ key: filterKey, page: 1 });
  const page = pageState.key === filterKey ? pageState.page : 1;

  const coursesQuery = useQuery({
    queryKey: ["courses", "options"],
    queryFn: () => fetchCourses({ search: "", status: "", categoryId: "", page: 1, pageSize: 100 }),
  });

  const query = useQuery({
    queryKey: ["batches", { search: debouncedSearch, status, courseId, page }],
    queryFn: () => fetchBatches({ search: debouncedSearch, status, courseId, page, pageSize: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  const data = query.data;
  const isRefreshing = query.isFetching && !query.isPending;
  const hasFilters = search.trim() !== "" || status !== "" || courseId !== "";

  const clearFilters = () => {
    setSearch("");
    setStatus("");
    setCourseId("");
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Batches" description="Each batch is one run of a course, with its own dates, seats and teachers.">
        <Button onClick={() => setCreateOpen(true)}>
          <Plus aria-hidden="true" />
          Add batch
        </Button>
      </PageHeader>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex w-full flex-col gap-3 sm:flex-row lg:max-w-xl">
          <div className="relative w-full sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, code or course"
              aria-label="Search batches"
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
          <div className="w-full sm:w-52">
            <NativeSelect
              value={courseId}
              onChange={(event) => setCourseId(event.target.value)}
              aria-label="Filter by course"
            >
              <option value="">All courses</option>
              {(coursesQuery.data?.items ?? []).map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title}
                </option>
              ))}
            </NativeSelect>
          </div>
        </div>

        <div role="group" aria-label="Filter by status" className="inline-flex self-start rounded-lg bg-muted p-1">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              aria-pressed={status === filter.value}
              onClick={() => setStatus(filter.value)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                status === filter.value
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {query.isPending ? (
        <ListSkeleton />
      ) : query.isError && !data ? (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>Could not load batches. Please try again.</span>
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
              <CalendarRange className="size-6 text-muted-foreground" aria-hidden="true" />
            )}
          </div>
          <div className="space-y-1">
            <p className="font-medium">{hasFilters ? "No batches match your filters" : "No batches yet"}</p>
            <p className="text-sm text-muted-foreground">
              {hasFilters
                ? "Try a different search, or clear the filters."
                : "Add the first batch of a course to start taking enrollments."}
            </p>
          </div>
          {hasFilters ? (
            <Button variant="outline" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus aria-hidden="true" />
              Add batch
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
                  <TableHead>Batch</TableHead>
                  <TableHead className="hidden md:table-cell">Course</TableHead>
                  <TableHead className="hidden lg:table-cell">Mode</TableHead>
                  <TableHead className="hidden xl:table-cell">Dates</TableHead>
                  <TableHead className="hidden sm:table-cell">Seats</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((batch) => (
                  <TableRow key={batch.id}>
                    <TableCell>
                      <div className="min-w-0">
                        <Link to={`/batches/${batch.id}`} className="block truncate font-medium hover:underline">
                          {batch.name}
                        </Link>
                        <p className="truncate font-mono text-xs text-muted-foreground">{batch.code}</p>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{batch.course.title}</TableCell>
                    <TableCell className="hidden lg:table-cell">
                      {modeLabel(batch.mode)}
                      {batch.center && <span className="text-muted-foreground"> &middot; {batch.center.name}</span>}
                    </TableCell>
                    <TableCell className="hidden xl:table-cell">
                      {formatDateRange(batch.startDate, batch.endDate)}
                    </TableCell>
                    <TableCell className="hidden tabular-nums sm:table-cell">
                      {seatsLabel(batch.enrolledCount, batch.capacity)}
                    </TableCell>
                    <TableCell>
                      <BatchStatusBadge status={batch.status} />
                    </TableCell>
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
            noun="batches"
            onPageChange={(next) => setPageState({ key: filterKey, page: next })}
          />
        </>
      ) : null}

      <BatchFormSheet batch={null} open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}
