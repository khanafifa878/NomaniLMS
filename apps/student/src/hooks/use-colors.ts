import { useColorScheme } from "react-native";

import { Colors, Gradients } from "@/constants/theme";

export function useColors() {
  const scheme = useColorScheme();
  return Colors[scheme === "dark" ? "dark" : "light"];
}

export function useGradients() {
  const scheme = useColorScheme();
  return Gradients[scheme === "dark" ? "dark" : "light"];
}
