import { createBrowserRouter, Navigate } from "react-router";
import { AppShell } from "@/components/layout/app-shell";
import { ProtectedRoute } from "@/components/protected-route";
import { AccountPage } from "@/features/account/account-page";
import { CategoriesPage } from "@/features/catalog/categories-page";
import { CentersPage } from "@/features/catalog/centers-page";
import { LoginPage } from "@/features/auth/login-page";
import { DashboardPage } from "@/features/dashboard/dashboard-page";
import { UserDetailPage } from "@/features/users/user-detail-page";
import { UsersListPage } from "@/features/users/users-list-page";

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <DashboardPage />, handle: { title: "Dashboard" } },
          {
            path: "students",
            element: <UsersListPage key="students" role="STUDENT" />,
            handle: { title: "Students" },
          },
          {
            path: "students/:id",
            element: <UserDetailPage key="student-detail" role="STUDENT" />,
            handle: { title: "Student" },
          },
          {
            path: "teachers",
            element: <UsersListPage key="teachers" role="TEACHER" />,
            handle: { title: "Teachers" },
          },
          {
            path: "teachers/:id",
            element: <UserDetailPage key="teacher-detail" role="TEACHER" />,
            handle: { title: "Teacher" },
          },
          { path: "categories", element: <CategoriesPage />, handle: { title: "Categories" } },
          { path: "centers", element: <CentersPage />, handle: { title: "Centers" } },
          { path: "account", element: <AccountPage />, handle: { title: "Account" } },
        ],
      },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
]);
