import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { fetchAllDuas, fetchDuaCategories, fetchDuaOfTheDay, setDuaFavorite } from "./duas-api";
import type { StudentDua } from "./types";

const DUAS_KEY = ["student", "duas", "all"] as const;
const TODAY_KEY = ["student", "duas", "today"] as const;
const CATEGORIES_KEY = ["student", "duas", "categories"] as const;

// All published duas are loaded once; lists, search and favourites are filtered on the phone.
export function useAllDuas() {
  return useQuery({ queryKey: DUAS_KEY, queryFn: fetchAllDuas, staleTime: 5 * 60_000 });
}

export function useDuaCategories() {
  return useQuery({ queryKey: CATEGORIES_KEY, queryFn: fetchDuaCategories, staleTime: 5 * 60_000 });
}

export function useDuaOfTheDay() {
  return useQuery({ queryKey: TODAY_KEY, queryFn: fetchDuaOfTheDay, staleTime: 30 * 60_000 });
}

export function useToggleFavorite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: { id: string; on: boolean }) => setDuaFavorite(variables.id, variables.on),
    onMutate: async ({ id, on }) => {
      await queryClient.cancelQueries({ queryKey: DUAS_KEY });
      const previous = queryClient.getQueryData<StudentDua[]>(DUAS_KEY);
      queryClient.setQueryData<StudentDua[]>(DUAS_KEY, (old) =>
        old?.map((dua) => (dua.id === id ? { ...dua, isFavorite: on } : dua)),
      );
      queryClient.setQueryData<StudentDua | null>(TODAY_KEY, (old) => (old && old.id === id ? { ...old, isFavorite: on } : old));
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(DUAS_KEY, context.previous);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: DUAS_KEY });
      void queryClient.invalidateQueries({ queryKey: TODAY_KEY });
    },
  });
}