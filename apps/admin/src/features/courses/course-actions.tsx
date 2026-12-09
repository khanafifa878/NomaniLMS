import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import { changeCourseStatus } from "./courses-api";
import type { Course, CourseStatus } from "./types";

export const COURSE_ACTIONS = {
  publish: {
    to: "PUBLISHED",
    title: "Publish",
    body: "Students will be able to see this course and join its batches.",
    confirm: "Publish course",
    success: "Course published",
    destructive: false,
  },
  unpublish: {
    to: "DRAFT",
    title: "Unpublish",
    body: "It will be hidden from students. Its batches and enrollments are kept.",
    confirm: "Unpublish course",
    success: "Course moved to draft",
    destructive: false,
  },
  archive: {
    to: "ARCHIVED",
    title: "Archive",
    body: "It will be hidden from students and cannot get new batches. You can restore it later.",
    confirm: "Archive course",
    success: "Course archived",
    destructive: true,
  },
  restore: {
    to: "DRAFT",
    title: "Restore",
    body: "It returns to drafts so you can edit and publish it again.",
    confirm: "Restore course",
    success: "Course restored to draft",
    destructive: false,
  },
} as const satisfies Record<string, { to: CourseStatus; [key: string]: unknown }>;

export type CourseActionKey = keyof typeof COURSE_ACTIONS;

interface CourseActionDialogProps {
  course: Course;
  action: CourseActionKey | null;
  onClose: () => void;
}

export function CourseActionDialog({ course, action, onClose }: CourseActionDialogProps) {
  const queryClient = useQueryClient();
  const config = action ? COURSE_ACTIONS[action] : null;

  const mutation = useMutation({
    mutationFn: (to: CourseStatus) => changeCourseStatus(course.id, to),
    onSuccess: async () => {
      toast.success(config?.success ?? "Course updated");
      onClose();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["course", course.id] }),
        queryClient.invalidateQueries({ queryKey: ["courses"] }),
      ]);
    },
  });

  const close = () => {
    if (mutation.isPending) return;
    mutation.reset();
    onClose();
  };

  const error = mutation.error;
  const problems = error instanceof ApiError ? (error.details ?? []) : [];
  const errorMessage =
    error instanceof ApiError ? error.message : error ? "Could not reach the server. Please try again." : null;

  return (
    <AlertDialog open={config !== null} onOpenChange={(open) => !open && close()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {config?.title} {course.title}?
          </AlertDialogTitle>
          <AlertDialogDescription>{config?.body}</AlertDialogDescription>
        </AlertDialogHeader>

        {errorMessage && (
          <Alert variant="destructive">
            <AlertDescription>
              <p>{errorMessage}</p>
              {problems.length > 0 && (
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {problems.map((problem) => (
                    <li key={problem.message}>{problem.message}</li>
                  ))}
                </ul>
              )}
            </AlertDescription>
          </Alert>
        )}

        <AlertDialogFooter>
          <Button variant="outline" onClick={close} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button
            variant={config?.destructive ? "destructive" : "default"}
            onClick={() => config && mutation.mutate(config.to)}
            disabled={mutation.isPending}
          >
            {mutation.isPending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
            {config?.confirm}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
