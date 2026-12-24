import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, Moon, Pencil, Plus, Search, SearchX, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { NativeSelect } from "@/components/native-select";
import { PageHeader } from "@/components/page-header";
import { PaginationBar } from "@/components/pagination-bar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  ConfirmDeleteDialog,
  EmptyCatalog,
  ListSkeleton,
  LoadError,
  describeError,
} from "@/features/catalog/catalog-shared";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { cn } from "@/lib/utils";
import { DuaFormSheet } from "./dua-form-sheet";
import { deleteDua, fetchDuaCategories, fetchDuas, setDuaReviewed } from "./duas-api";
import type { Dua } from "./types";

const PAGE_SIZE = 10;

const STATUS_FILTERS = [
  { value: "", label: "All" },
  { value: "true", label: "Published" },
  { value: "false", label: "Draft" },
] as const;

type StatusFilter = (typeof STATUS_FILTERS)[number]["value"];

function Pill({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium", className)}>
      {children}
    </span>
  );
}

export function DuasListPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("");
  const [categoryId, setCategoryId] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Dua | null>(null);
  const [deleting, setDeleting] = useState<Dua | null>(null);
  const debouncedSearch = useDebouncedValue(search.trim(), 300);

  // The page number belongs to one combination of filters; changing a filter starts again at page 1.
  const filterKey = `${debouncedSearch}|${status}|${categoryId}`;
  const [pageState, setPageState] = useState({ key: filterKey, page: 1 });
  const page = pageState.key === filterKey ? pageState.page : 1;

  const categoriesQuery = useQuery({ queryKey: ["dua-categories"], queryFn: fetchDuaCategories });

  const query = useQuery({
    queryKey: ["duas", { search: debouncedSearch, status, categoryId, page }],
    queryFn: () => fetchDuas({ search: debouncedSearch, published: status, categoryId, page, pageSize: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });

  const reviewMutation = useMutation({
    mutationFn: (vars: { id: string; reviewed: boolean }) => setDuaReviewed(vars.id, vars.reviewed),
    onSuccess: async (_dua, vars) => {
      toast.success(vars.reviewed ? "Marked as reviewed" : "Review mark removed");
      await queryClient.invalidateQueries({ queryKey: ["duas"] });
    },
    onError: (error) => toast.error(describeError(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteDua(id),
    onSuccess: async () => {
      toast.success("Dua deleted");
      setDeleting(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["duas"] }),
        queryClient.invalidateQueries({ queryKey: ["dua-categories"] }),
      ]);
    },
  });

  const data = query.data;
  const isRefreshing = query.isFetching && !query.isPending;
  const hasFilters = search.trim() !== "" || status !== "" || categoryId !== "";
  const clearFilters = () => {
    setSearch("");
    setStatus("");
    setCategoryId("");
  };
  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (dua: Dua) => {
    setEditing(dua);
    setFormOpen(true);
  };
  const closeDelete = () => {
    setDeleting(null);
    deleteMutation.reset();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Duas"
        description="Duas and adhkar that students read in the app. Have the Arabic text reviewed before publishing."
      >
        <Button onClick={openCreate}>
          <Plus aria-hidden="true" />
          Add dua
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
              placeholder="Search duas"
              aria-label="Search duas"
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
          <div className="w-full sm:w-56">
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
        <ListSkeleton label="Loading duas" />
      ) : query.isError && !data ? (
        <LoadError message="Could not load duas." onRetry={() => void query.refetch()} />
      ) : data && data.items.length === 0 ? (
        hasFilters ? (
          <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed bg-card px-6 py-14 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted">
              <SearchX className="size-6 text-muted-foreground" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="font-medium">No duas match your filters</p>
              <p className="text-sm text-muted-foreground">Try a different search, or clear the filters.</p>
            </div>
            <Button variant="outline" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        ) : (
          <EmptyCatalog
            icon={Moon}
            title="No duas yet"
            description="Add the first dua for students to read."
            actionLabel="Add dua"
            onAction={openCreate}
          />
        )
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
                  <TableHead>Dua</TableHead>
                  <TableHead className="hidden md:table-cell">Arabic</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden sm:table-cell">Review</TableHead>
                  <TableHead className="w-32">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((dua) => {
                  const reviewed = dua.reviewedAt !== null;
                  return (
                    <TableRow key={dua.id}>
                      <TableCell>
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => openEdit(dua)}
                            className="block max-w-full truncate text-left font-medium hover:underline"
                          >
                            {dua.title}
                          </button>
                          <p className="truncate text-xs text-muted-foreground">
                            {dua.category.name}
                            {dua.repeatCount > 1 ? <> &middot; repeat {dua.repeatCount}</> : null}
                            {dua.featuredOn ? <> &middot; dua of the day {dua.featuredOn.slice(0, 10)}</> : null}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="hidden max-w-[22rem] md:table-cell">
                        <p dir="rtl" lang="ar" className="truncate text-lg leading-loose">
                          {dua.arabic}
                        </p>
                      </TableCell>
                      <TableCell>
                        {dua.isPublished ? (
                          <Pill className="border-transparent bg-emerald-600 text-white">Published</Pill>
                        ) : (
                          <Pill className="border-transparent bg-muted text-muted-foreground">Draft</Pill>
                        )}
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        {reviewed ? (
                          <Pill className="border-emerald-600/40 text-emerald-700 dark:text-emerald-400">
                            <BadgeCheck className="size-3.5" aria-hidden="true" />
                            Reviewed
                          </Pill>
                        ) : (
                          <Pill className="border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-400">
                            Needs review
                          </Pill>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={reviewMutation.isPending}
                            onClick={() => reviewMutation.mutate({ id: dua.id, reviewed: !reviewed })}
                            title={reviewed ? "Remove the reviewed mark" : "Mark as reviewed"}
                            aria-label={reviewed ? `Remove the reviewed mark from ${dua.title}` : `Mark ${dua.title} as reviewed`}
                          >
                            <BadgeCheck className={reviewed ? "text-emerald-600" : undefined} aria-hidden="true" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => openEdit(dua)} aria-label={`Edit ${dua.title}`}>
                            <Pencil aria-hidden="true" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => setDeleting(dua)} aria-label={`Delete ${dua.title}`}>
                            <Trash2 aria-hidden="true" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <PaginationBar
            page={data.pagination.page}
            totalPages={data.pagination.totalPages}
            total={data.pagination.total}
            pageSize={data.pagination.pageSize}
            noun="duas"
            onPageChange={(next) => setPageState({ key: filterKey, page: next })}
          />
        </>
      ) : null}

      <DuaFormSheet dua={editing} open={formOpen} onOpenChange={setFormOpen} />

      <ConfirmDeleteDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) closeDelete();
        }}
        title={`Delete ${deleting?.title ?? "dua"}?`}
        description="This permanently removes the dua and every student's favourite mark on it. To hide it instead, switch it back to a draft."
        pending={deleteMutation.isPending}
        error={deleteMutation.isError ? describeError(deleteMutation.error) : null}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting.id);
        }}
      />
    </div>
  );
}