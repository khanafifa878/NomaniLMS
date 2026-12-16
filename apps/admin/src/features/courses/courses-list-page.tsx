import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { BookOpen, Plus, Search, SearchX, Star, X } from "lucide-react";
import { Link } from "react-router";
import { NativeSelect } from "@/components/native-select";
import { PageHeader } from "@/components/page-header";
import { PaginationBar } from "@/components/pagination-bar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fetchCategories } from "@/features/catalog/catalog-api";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { cn } from "@/lib/utils";
import { formatDuration, formatFee, levelLabel } from "./course-utils";
import { CourseFormSheet } from "./course-form-sheet";
import { CourseStatusBadge } from "./course-status-badge";
import { CourseThumbnail } from "./course-thumbnail";
import { fetchCourses } from "./courses-api";

const PAGE_SIZE = 10;

const STATUS_FILTERS = [
  { value: "", label: "All" },
  { value: "DRAFT", label: "Draft" },
  { value: "PUBLISHED", label: "Published" },
  { value: "ARCHIVED", label: "Archived" },
] as const;

type StatusFilter = (typeof STATUS_FILTERS)[number]["value"];

function ListSkeleton() {
  return (
    <div role="status" aria-label="Loading courses" className="divide-y rounded-xl border bg-card">
      {Array.from({ length: 5 }, (_, index) => (
        <div key={index} className="flex items-center gap-4 p-4">
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-52" />
            <Skeleton className="h-3 w-32" />
          </div>
          <Skeleton className="hidden h-4 w-16 sm:block" />
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function CoursesListPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("");
  const [categoryId, setCategoryId] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const debouncedSearch = useDebouncedValue(search.trim(), 300);

  // The page number belongs to one combination of filters; changing a filter starts again at page 1.
  const filterKey = `${debouncedSearch}|${status}|${categoryId}`;
  const [pageState, setPageState] = useState({ key: filterKey, page: 1 });
  const page = pageState.key === filterKey ? pageState.page : 1;

  const categoriesQuery = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });

  const query = useQuery({
    queryKey: ["courses", { search: debouncedSearch, status, categoryId, page }],
    queryFn: () =>
      fetchCourses({ search: debouncedSearch, status, categoryId, page, pageSize: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  const data = query.data;
  const isRefreshing = query.isFetching && !query.isPending;
  const hasFilters = search.trim() !== "" || status !== "" || categoryId !== "";

  const clearFilters = () => {
    setSearch("");
    setStatus("");
    setCategoryId("");
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Courses" description="Everything the institute teaches. Publish a course when it is ready.">
        <Button onClick={() => setCreateOpen(true)}>
          <Plus aria-hidden="true" />
          Add course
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
              placeholder="Search courses"
              aria-label="Search courses"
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
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
              aria-label="Filter by category"
            >
              <option value="">All categories</option>
              {(categoriesQuery.data ?? []).map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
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
            <span>Could not load courses. Please try again.</span>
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
              <BookOpen className="size-6 text-muted-foreground" aria-hidden="true" />
            )}
          </div>
          <div className="space-y-1">
            <p className="font-medium">{hasFilters ? "No courses match your filters" : "No courses yet"}</p>
            <p className="text-sm text-muted-foreground">
              {hasFilters
                ? "Try a different search, or clear the filters."
                : "Add your first course. You will need at least one category."}
            </p>
          </div>
          {hasFilters ? (
            <Button variant="outline" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus aria-hidden="true" />
              Add course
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
                  <TableHead>Course</TableHead>
                  <TableHead className="hidden md:table-cell">Level</TableHead>
                  <TableHead className="hidden lg:table-cell">Duration</TableHead>
                  <TableHead>Fee</TableHead>
                  <TableHead className="hidden sm:table-cell">Batches</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((course) => (
                  <TableRow key={course.id}>
                    <TableCell>
                      <div className="flex min-w-0 items-center gap-3"><CourseThumbnail url={course.thumbnailUrl} title={course.title} className="size-11 shrink-0" /><div className="min-w-0">
                        <Link
                          to={`/courses/${course.id}`}
                          className="flex items-center gap-1.5 truncate font-medium hover:underline"
                        >
                          {course.title}
                          {course.isFeatured && (
                            <Star className="size-3.5 shrink-0 fill-gold text-gold" aria-label="Featured" />
                          )}
                        </Link>
                        <p className="truncate text-xs text-muted-foreground">{course.category.name}</p>
                      </div></div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{levelLabel(course.level)}</TableCell>
                    <TableCell className="hidden lg:table-cell">
                      {formatDuration(course.durationValue, course.durationUnit)}
                    </TableCell>
                    <TableCell className="tabular-nums">{formatFee(course.feePaise)}</TableCell>
                    <TableCell className="hidden tabular-nums sm:table-cell">{course.batchCount}</TableCell>
                    <TableCell>
                      <CourseStatusBadge status={course.status} />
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
            noun="courses"
            onPageChange={(next) => setPageState({ key: filterKey, page: next })}
          />
        </>
      ) : null}

      <CourseFormSheet course={null} open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}
