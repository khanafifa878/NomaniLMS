import { Ionicons } from "@expo/vector-icons";

export type IconName = keyof typeof Ionicons.glyphMap;

// The admin chooses an icon name; anything unknown falls back to a book.
export function iconFor(name: string): IconName {
  return name in Ionicons.glyphMap ? (name as IconName) : "book-outline";
}