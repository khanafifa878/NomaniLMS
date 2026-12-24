import {
  BookOpen,
  CalendarRange,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  MapPin,
  Moon,
  Tags,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface NavItem {
  title: string;
  to: string;
  icon: LucideIcon;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

// Only pages that exist are listed here. New pages add themselves as they are built.
export const navGroups: NavGroup[] = [
  {
    label: "Overview",
    items: [{ title: "Dashboard", to: "/", icon: LayoutDashboard }],
  },
  {
    label: "People",
    items: [
      { title: "Students", to: "/students", icon: GraduationCap },
      { title: "Teachers", to: "/teachers", icon: Users },
    ],
  },
  {
    label: "Catalog",
    items: [
      { title: "Courses", to: "/courses", icon: BookOpen },
      { title: "Batches", to: "/batches", icon: CalendarRange },
      { title: "Categories", to: "/categories", icon: Tags },
      { title: "Centers", to: "/centers", icon: MapPin },
    ],
  },
  {
    label: "Admissions",
    items: [{ title: "Enrollments", to: "/enrollments", icon: ClipboardList }],
  },
  {
    label: "Content",
    items: [{ title: "Duas", to: "/duas", icon: Moon }],
  },
];
