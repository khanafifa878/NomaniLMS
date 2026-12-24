import { createBrowserRouter, Navigate } from "react-router";
import { AppShell } from "@/components/layout/app-shell";
import { ProtectedRoute } from "@/components/protected-route";
import { AccountPage } from "@/features/account/account-page";
import { BatchDetailPage } from "@/features/batches/batch-detail-page";
import { BatchesListPage } from "@/features/batches/batches-list-page";
import { CategoriesPage } from "@/features/catalog/categories-page";
import { CentersPage } from "@/features/catalog/centers-page";
import { CourseDetailPage } from "@/features/courses/course-detail-page";
import { CoursesListPage } from "@/features/courses/courses-list-page";
import { LoginPage } from "@/features/auth/login-page";
import { DashboardPage } from "@/features/dashboard/dashboard-page";
import { EnrollmentsListPage } from "@/features/enrollments/enrollments-list-page";
import { DuasListPage } from "@/features/duas/duas-list-page";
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
          { path: "courses", element: <CoursesListPage />, handle: { title: "Courses" } },
          { path: "courses/:id", element: <CourseDetailPage />, handle: { title: "Course" } },
          { path: "batches", element: <BatchesListPage />, handle: { title: "Batches" } },
          { path: "batches/:id", element: <BatchDetailPage />, handle: { title: "Batch" } },
          { path: "categories", element: <CategoriesPage />, handle: { title: "Categories" } },
          { path: "centers", element: <CentersPage />, handle: { title: "Centers" } },
          { path: "enrollments", element: <EnrollmentsListPage />, handle: { title: "Enrollments" } },
          { path: "duas", element: <DuasListPage />, handle: { title: "Duas" } },
          { path: "account", element: <AccountPage />, handle: { title: "Account" } },
        ],
      },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
]);
