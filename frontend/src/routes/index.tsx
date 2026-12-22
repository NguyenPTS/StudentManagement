import React from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import Layout from "../components/layout/Layout";
import ProtectedRoute from "../components/ProtectedRoute";
import { useAuth } from "../context/AuthContext";
import Login from "../pages/auth/Login";
import Register from "../pages/auth/register";
import ResetPassword from "../pages/auth/ResetPassword";
import Dashboard from "../pages/dashboard";
import StudentList from "../pages/management/students/list/StudentList";
import StudentForm from "../pages/management/students/forms/StudentForm";
import ClassList from "../pages/management/classes/list/ClassList";
import ClassForm from "../pages/management/classes/forms/ClassForm";
import ClassStudents from "../pages/management/classes/components/ClassStudents";
import ClassAttendance from "../pages/management/classes/components/ClassAttendance";
import TeacherList from "../pages/management/teachers/list/TeacherList";
import TeacherForm from "../pages/management/teachers/forms/TeacherForm";
import GradeManagement from "../pages/management/grades/GradeManagement";
import UserManagement from "../pages/management/users/list/UserManagement";
import CreateUserForm from "../pages/management/users/forms/CreateUserForm";
import UserForm from "../pages/management/users/forms/UserForm";
import StudentPortalDashboard from "../pages/portal/StudentPortalDashboard";
import MySchedule from "../pages/portal/MySchedule";
import MyGrades from "../pages/portal/MyGrades";
import MyAttendance from "../pages/portal/MyAttendance";
import Profile from "../pages/profile/Profile";
import NotFound from "../pages/NotFound";

const HomeRedirect: React.FC = () => {
  const { user } = useAuth();
  return (
    <Navigate to={user?.role === "student" ? "/portal" : "/dashboard"} replace />
  );
};

export const router = createBrowserRouter([
  {
    path: "/",
    element: (
      <ProtectedRoute>
        <Layout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <HomeRedirect /> },
      {
        path: "dashboard",
        element: (
          <ProtectedRoute allowedRoles={["admin", "teacher"]}>
            <Dashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: "students",
        children: [
          {
            index: true,
            element: (
              <ProtectedRoute allowedRoles={["admin", "teacher"]}>
                <StudentList />
              </ProtectedRoute>
            ),
          },
          {
            path: "create",
            element: (
              <ProtectedRoute allowedRoles={["admin", "teacher"]}>
                <StudentForm />
              </ProtectedRoute>
            ),
          },
          {
            path: "edit/:id",
            element: (
              <ProtectedRoute allowedRoles={["admin", "teacher"]}>
                <StudentForm />
              </ProtectedRoute>
            ),
          },
        ],
      },
      {
        path: "classes",
        children: [
          {
            index: true,
            element: (
              <ProtectedRoute allowedRoles={["admin", "teacher"]}>
                <ClassList />
              </ProtectedRoute>
            ),
          },
          {
            path: "create",
            element: (
              <ProtectedRoute allowedRoles={["admin", "teacher"]}>
                <ClassForm />
              </ProtectedRoute>
            ),
          },
          {
            path: "edit/:id",
            element: (
              <ProtectedRoute allowedRoles={["admin", "teacher"]}>
                <ClassForm />
              </ProtectedRoute>
            ),
          },
          {
            path: ":id/students",
            element: (
              <ProtectedRoute allowedRoles={["admin", "teacher"]}>
                <ClassStudents />
              </ProtectedRoute>
            ),
          },
          {
            path: ":id/attendance",
            element: (
              <ProtectedRoute allowedRoles={["admin", "teacher"]}>
                <ClassAttendance />
              </ProtectedRoute>
            ),
          },
        ],
      },
      {
        path: "teachers",
        children: [
          {
            index: true,
            element: (
              <ProtectedRoute allowedRoles={["admin", "teacher"]}>
                <TeacherList />
              </ProtectedRoute>
            ),
          },
          {
            path: "create",
            element: (
              <ProtectedRoute allowedRoles={["admin"]}>
                <TeacherForm />
              </ProtectedRoute>
            ),
          },
          {
            path: "edit/:id",
            element: (
              <ProtectedRoute allowedRoles={["admin"]}>
                <TeacherForm />
              </ProtectedRoute>
            ),
          },
        ],
      },
      {
        path: "grades",
        element: (
          <ProtectedRoute allowedRoles={["admin", "teacher"]}>
            <GradeManagement />
          </ProtectedRoute>
        ),
      },
      {
        path: "users",
        children: [
          {
            index: true,
            element: (
              <ProtectedRoute allowedRoles={["admin"]}>
                <UserManagement />
              </ProtectedRoute>
            ),
          },
          {
            path: "create",
            element: (
              <ProtectedRoute allowedRoles={["admin"]}>
                <CreateUserForm />
              </ProtectedRoute>
            ),
          },
          {
            path: "edit/:id",
            element: (
              <ProtectedRoute allowedRoles={["admin"]}>
                <UserForm />
              </ProtectedRoute>
            ),
          },
        ],
      },
      // Student Portal routes
      {
        path: "portal",
        element: (
          <ProtectedRoute allowedRoles={["student"]}>
            <StudentPortalDashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: "my-schedule",
        element: (
          <ProtectedRoute allowedRoles={["student"]}>
            <MySchedule />
          </ProtectedRoute>
        ),
      },
      {
        path: "my-grades",
        element: (
          <ProtectedRoute allowedRoles={["student"]}>
            <MyGrades />
          </ProtectedRoute>
        ),
      },
      {
        path: "my-attendance",
        element: (
          <ProtectedRoute allowedRoles={["student"]}>
            <MyAttendance />
          </ProtectedRoute>
        ),
      },
      { path: "profile", element: <Profile /> },
    ],
  },
  { path: "/login", element: <Login /> },
  { path: "/register", element: <Register /> },
  { path: "/reset-password", element: <ResetPassword /> },
  { path: "/reset-password/:token", element: <ResetPassword /> },
  { path: "*", element: <NotFound /> },
]);
