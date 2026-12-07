import { LayoutDashboard } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface NavItem {
  title: string;
  to: string;
  icon: LucideIcon;
}

// Only pages that exist are listed here. New pages add themselves as they are built.
export const mainNav: NavItem[] = [{ title: "Dashboard", to: "/", icon: LayoutDashboard }];
