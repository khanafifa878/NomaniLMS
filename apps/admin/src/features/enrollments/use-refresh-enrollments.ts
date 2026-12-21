import { useQueryClient } from "@tanstack/react-query";

// Everything on screen that depends on enrollments or seat counts.
const AFFECTED_KEYS = ["enrollments", "enrollment", "batch", "batches", "batch-options", "student-options", "dashboard"];

export function useRefreshEnrollments() {
  const queryClient = useQueryClient();
  return () => Promise.all(AFFECTED_KEYS.map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
}
