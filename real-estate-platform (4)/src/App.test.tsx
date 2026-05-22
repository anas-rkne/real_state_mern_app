import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import App from './App';

vi.mock('./pages/HomePage', () => ({ default: () => <div>HomePage</div> }));
vi.mock('./pages/LoginPage', () => ({ default: () => <div>LoginPage</div> }));
vi.mock('./pages/RegisterPage', () => ({ default: () => <div>RegisterPage</div> }));
vi.mock('./pages/NotFoundPage', () => ({ default: () => <div>NotFoundPage</div> }));
vi.mock('./pages/PropertiesPage', () => ({ default: () => <div>PropertiesPage</div> }));
vi.mock('./pages/PropertyDetailsPage', () => ({ default: () => <div /> }));
vi.mock('./pages/AboutPage', () => ({ default: () => <div /> }));
vi.mock('./pages/ContactPage', () => ({ default: () => <div /> }));
vi.mock('./pages/ForgotPasswordPage', () => ({ default: () => <div /> }));
vi.mock('./pages/ResetPasswordPage', () => ({ default: () => <div /> }));
vi.mock('./pages/DashboardPage', () => ({ default: () => <div>DashboardPage</div> }));
vi.mock('./pages/ProfilePage', () => ({ default: () => <div /> }));
vi.mock('./pages/FavoritesPage', () => ({ default: () => <div /> }));
vi.mock('./pages/MessagesPage', () => ({ default: () => <div /> }));
vi.mock('./pages/MyPropertiesPage', () => ({ default: () => <div /> }));
vi.mock('./pages/CreatePropertyPage', () => ({ default: () => <div /> }));
vi.mock('./pages/EditPropertyPage', () => ({ default: () => <div /> }));
vi.mock('./pages/MyInterestsPage', () => ({ default: () => <div /> }));
vi.mock('./pages/PropertyInterestsPage', () => ({ default: () => <div /> }));
vi.mock('./pages/NotificationsPage', () => ({ default: () => <div /> }));
vi.mock('./pages/UserSettingsPage', () => ({ default: () => <div /> }));
vi.mock('./pages/ConversationsPage', () => ({ default: () => <div /> }));
vi.mock('./pages/admin/AdminDashboardPage', () => ({ default: () => <div /> }));
vi.mock('./pages/admin/AdminUsersPage', () => ({ default: () => <div /> }));
vi.mock('./pages/admin/AdminPropertiesPage', () => ({ default: () => <div /> }));
vi.mock('./pages/admin/AdminReportsPage', () => ({ default: () => <div /> }));
vi.mock('./pages/admin/AdminCitiesPage', () => ({ default: () => <div /> }));
vi.mock('./pages/admin/AdminSettingsPage', () => ({ default: () => <div /> }));

vi.mock('react-hot-toast', () => ({ Toaster: () => <div data-testid="toaster" />, default: { success: vi.fn(), error: vi.fn() } }));
vi.mock('./context/AuthContext', () => ({
  AuthProvider: ({ children }: any) => <>{children}</>,
  useAuth: () => ({ isAuthenticated: false, user: null }),
}));
vi.mock('./components/common/ProtectedRoute', () => ({
  default: ({ children }: any) => <>{children}</>,
}));
vi.mock('./components/chat/ChatWindow', () => ({ default: ({ onClose }: any) => <div data-testid="chat-window"><button onClick={onClose}>Close</button></div> }));

vi.mock('./layouts/PublicLayout', () => {
  const { Outlet } = require('react-router-dom');
  return { default: () => <Outlet /> };
});
vi.mock('./layouts/AuthLayout', () => {
  const { Outlet } = require('react-router-dom');
  return { default: () => <Outlet /> };
});
vi.mock('./layouts/UserDashboardLayout', () => {
  const { Outlet } = require('react-router-dom');
  return { default: () => <Outlet /> };
});
vi.mock('./layouts/AdminDashboardLayout', () => {
  const { Outlet } = require('react-router-dom');
  return { default: () => <Outlet /> };
});

describe('App routing', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/');
  });

  it('renders HomePage at /', () => {
    render(<App />);
    expect(screen.getByText('HomePage')).toBeInTheDocument();
  });

  it('renders LoginPage at /login', () => {
    window.history.pushState({}, '', '/login');
    render(<App />);
    expect(screen.getByText('LoginPage')).toBeInTheDocument();
  });

  it('renders RegisterPage at /register', () => {
    window.history.pushState({}, '', '/register');
    render(<App />);
    expect(screen.getByText('RegisterPage')).toBeInTheDocument();
  });

  it('renders NotFoundPage at /nonexistent', () => {
    window.history.pushState({}, '', '/nonexistent');
    render(<App />);
    expect(screen.getByText('NotFoundPage')).toBeInTheDocument();
  });

  it('renders PropertiesPage at /properties', () => {
    window.history.pushState({}, '', '/properties');
    render(<App />);
    expect(screen.getByText('PropertiesPage')).toBeInTheDocument();
  });

  it('redirects /dashboard to /user/dashboard', async () => {
    window.history.pushState({}, '', '/dashboard');
    render(<App />);
    await waitFor(() => {
      expect(screen.getByText('DashboardPage')).toBeInTheDocument();
    });
  });

  it('chat button is visible', () => {
    render(<App />);
    expect(screen.getByText('تواصل معنا')).toBeInTheDocument();
  });

  it('chat window opens when button clicked', () => {
    render(<App />);
    const chatButton = screen.getByText('تواصل معنا');
    fireEvent.click(chatButton);
    expect(screen.getByTestId('chat-window')).toBeInTheDocument();
  });

  it('chat window closes when close button clicked', () => {
    render(<App />);
    const chatButton = screen.getByText('تواصل معنا');
    fireEvent.click(chatButton);
    expect(screen.getByTestId('chat-window')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Close'));
    expect(screen.queryByTestId('chat-window')).not.toBeInTheDocument();
  });

  it('Toaster component is rendered', () => {
    render(<App />);
    expect(screen.getByTestId('toaster')).toBeInTheDocument();
  });

  it('renders home page by default', () => {
    render(<App />);
    expect(screen.getByText('HomePage')).toBeInTheDocument();
  });
});
