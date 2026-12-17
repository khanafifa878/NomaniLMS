import { useFocusEffect } from "expo-router";
import { useCallback, useRef } from "react";

// Reloads data when a screen comes back into view. The first time it is shown is skipped,
// because the screen already loads its data then. Pass a stable function such as query.refetch.
export function useRefreshOnFocus(refetch: () => unknown) {
  const firstShow = useRef(true);

  useFocusEffect(
    useCallback(() => {
      if (firstShow.current) {
        firstShow.current = false;
        return;
      }
      void refetch();
    }, [refetch]),
  );
}