import React, { Suspense, lazy } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import ProtectedRoute from '../components/ProtectedRoute';
import Loading from '../components/Loading';
import { useAuth } from '../context/AuthContext';
import Login from '../pages/auth/Login';
import Register from '../pages/auth/register';
import ResetPassword from '../pages/auth/ResetPassword';
import NotFound from '../pages/NotFound';

// Code-split heavy dashboard, charts, management, and student portal pages
const Dashboard = lazy(() => import('../pages/dashboard'));
const StudentList = lazy(
  () => import('../pages/management/students/list/StudentList')
);
const StudentForm = lazy(
  () => import('../pages/management/students/forms/StudentForm')
);
const ClassList = lazy(
  () => import('../pages/management/classes/list/ClassList')
);
const ClassForm = lazy(
  () => import('../pages/management/classes/forms/ClassForm')
);
const ClassStudents = lazy(
  () => import('../pages/management/classes/components/ClassStudents')
);
const ClassAttendance = lazy(
  () => import('../pages/management/classes/components/ClassAttendance')
);
const TeacherList = lazy(
  () => import('../pages/management/teachers/list/TeacherList')
);
const TeacherForm = lazy(
  () => import('../pages/management/teachers/forms/TeacherForm')
);
const GradeManagement = lazy(
  () => import('../pages/management/grades/GradeManagement')
);
const UserManagement = lazy(
  () => import('../pages/management/users/list/UserManagement')
);
const CreateUserForm = lazy(
  () => import('../pages/management/users/forms/CreateUserForm')
);
const UserForm = lazy(
  () => import('../pages/management/users/forms/UserForm')
);
const StudentPortalDashboard = lazy(
  () => import('../pages/portal/StudentPortalDashboard')
);
const MySchedule = lazy(() => import('../pages/portal/MySchedule'));
const MyGrades = lazy(() => import('../pages/portal/MyGrades'));
const MyAttendance = lazy(() => import('../pages/portal/MyAttendance'));
const Profile = lazy(() => import('../pages/profile/Profile'));

const withSuspense = (node: React.ReactNode) => (
  <Suspense fallback={<Loading />}>{node}</Suspense>
);

const HomeRedirect: React.FC = () => {
  const { user } = useAuth();
  return (
    <Navigate to={user?.role === 'student' ? '/portal' : '/dashboard'} replace />
  );
};

export const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <Layout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <HomeRedirect /> },
      {
        path: 'dashboard',
        element: (
          <ProtectedRoute allowedRoles={['admin', 'teacher']}>
            {withSuspense(<Dashboard />)}
          </ProtectedRoute>
        ),
      },
      {
        path: 'students',
        children: [
          {
            index: true,
            element: (
              <ProtectedRoute allowedRoles={['admin', 'teacher']}>
                {withSuspense(<StudentList />)}
              </ProtectedRoute>
            ),
          },
          {
            path: 'create',
            element: (
              <ProtectedRoute allowedRoles={['admin', 'teacher']}>
                {withSuspense(<StudentForm />)}
              </ProtectedRoute>
            ),
          },
          {
            path: 'edit/:id',
            element: (
              <ProtectedRoute allowedRoles={['admin', 'teacher']}>
                {withSuspense(<StudentForm />)}
              </ProtectedRoute>
            ),
          },
        ],
      },
      {
        path: 'classes',
        children: [
          {
            index: true,
            element: (
              <ProtectedRoute allowedRoles={['admin', 'teacher']}>
                {withSuspense(<ClassList />)}
              </ProtectedRoute>
            ),
          },
          {
            path: 'create',
            element: (
              <ProtectedRoute allowedRoles={['admin', 'teacher']}>
                {withSuspense(<ClassForm />)}
              </ProtectedRoute>
            ),
          },
          {
            path: 'edit/:id',
            element: (
              <ProtectedRoute allowedRoles={['admin', 'teacher']}>
                {withSuspense(<ClassForm />)}
              </ProtectedRoute>
            ),
          },
          {
            path: ':id/students',
            element: (
              <ProtectedRoute allowedRoles={['admin', 'teacher']}>
                {withSuspense(<ClassStudents />)}
              </ProtectedRoute>
            ),
          },
          {
            path: ':id/attendance',
            element: (
              <ProtectedRoute allowedRoles={['admin', 'teacher']}>
                {withSuspense(<ClassAttendance />)}
              </ProtectedRoute>
            ),
          },
        ],
      },
      {
        path: 'teachers',
        children: [
          {
            index: true,
            element: (
              <ProtectedRoute allowedRoles={['admin', 'teacher']}>
                {withSuspense(<TeacherList />)}
              </ProtectedRoute>
            ),
          },
          {
            path: 'create',
            element: (
              <ProtectedRoute allowedRoles={['admin']}>
                {withSuspense(<TeacherForm />)}
              </ProtectedRoute>
            ),
          },
          {
            path: 'edit/:id',
            element: (
              <ProtectedRoute allowedRoles={['admin']}>
                {withSuspense(<TeacherForm />)}
              </ProtectedRoute>
            ),
          },
        ],
      },
      {
        path: 'grades',
        element: (
          <ProtectedRoute allowedRoles={['admin', 'teacher']}>
            {withSuspense(<GradeManagement />)}
          </ProtectedRoute>
        ),
      },
      {
        path: 'users',
        children: [
          {
            index: true,
            element: (
              <ProtectedRoute allowedRoles={['admin']}>
                {withSuspense(<UserManagement />)}
              </ProtectedRoute>
            ),
          },
          {
            path: 'create',
            element: (
              <ProtectedRoute allowedRoles={['admin']}>
                {withSuspense(<CreateUserForm />)}
              </ProtectedRoute>
            ),
          },
          {
            path: 'edit/:id',
            element: (
              <ProtectedRoute allowedRoles={['admin']}>
                {withSuspense(<UserForm />)}
              </ProtectedRoute>
            ),
          },
        ],
      },
      // Student Portal routes
      {
        path: 'portal',
        element: (
          <ProtectedRoute allowedRoles={['student']}>
            {withSuspense(<StudentPortalDashboard />)}
          </ProtectedRoute>
        ),
      },
      {
        path: 'my-schedule',
        element: (
          <ProtectedRoute allowedRoles={['student']}>
            {withSuspense(<MySchedule />)}
          </ProtectedRoute>
        ),
      },
      {
        path: 'my-grades',
        element: (
          <ProtectedRoute allowedRoles={['student']}>
            {withSuspense(<MyGrades />)}
          </ProtectedRoute>
        ),
      },
      {
        path: 'my-attendance',
        element: (
          <ProtectedRoute allowedRoles={['student']}>
            {withSuspense(<MyAttendance />)}
          </ProtectedRoute>
        ),
      },
      { path: 'profile', element: withSuspense(<Profile />) },
    ],
  },
  { path: '/login', element: <Login /> },
  { path: '/register', element: <Register /> },
  { path: '/reset-password', element: <ResetPassword /> },
  { path: '/reset-password/:token', element: <ResetPassword /> },
  { path: '*', element: <NotFound /> },
]);
