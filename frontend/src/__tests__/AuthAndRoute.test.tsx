import '@testing-library/jest-dom';
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import ProtectedRoute from '../components/ProtectedRoute';
import axiosInstance from '../services/axiosInstance';

jest.mock('../services/axiosInstance', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

const mockedAxios = axiosInstance as jest.Mocked<typeof axiosInstance>;

const renderWithRoutes = (
  initialPath: string,
  allowedRoles?: ('admin' | 'teacher' | 'student')[]
) =>
  render(
    <AuthProvider>
      <MemoryRouter
        initialEntries={[initialPath]}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <Routes>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route path="/dashboard" element={<div>Dashboard Page</div>} />
          <Route path="/portal" element={<div>Student Portal Page</div>} />
          <Route
            path="/secret"
            element={
              <ProtectedRoute allowedRoles={allowedRoles}>
                <div>Secret Admin Content</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );

describe('AuthContext & ProtectedRoute', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('redirects unauthenticated users to /login when /auth/me fails', async () => {
    mockedAxios.get.mockRejectedValueOnce(new Error('Unauthorized'));

    renderWithRoutes('/secret');

    await waitFor(() => {
      expect(screen.getByText('Login Page')).toBeInTheDocument();
    });
    expect(mockedAxios.get).toHaveBeenCalledWith('/auth/me');
  });

  it('redirects teacher away from admin-only route to /dashboard', async () => {
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        _id: '1',
        name: 'Teacher A',
        email: 'teacher@example.com',
        role: 'teacher',
        status: 'active',
      },
    });

    renderWithRoutes('/secret', ['admin']);

    await waitFor(() => {
      expect(screen.getByText('Dashboard Page')).toBeInTheDocument();
    });
  });

  it('renders protected content for authorized admin user', async () => {
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        _id: '2',
        name: 'Admin A',
        email: 'admin@example.com',
        role: 'admin',
        status: 'active',
      },
    });

    renderWithRoutes('/secret', ['admin']);

    await waitFor(() => {
      expect(screen.getByText('Secret Admin Content')).toBeInTheDocument();
    });
  });

  it('redirects student away from staff-only route to /portal', async () => {
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        _id: '3',
        name: 'Student A',
        email: 'student@example.com',
        role: 'student',
        status: 'active',
      },
    });

    renderWithRoutes('/secret', ['admin', 'teacher']);

    await waitFor(() => {
      expect(screen.getByText('Student Portal Page')).toBeInTheDocument();
    });
  });
});
