import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import ChatWindow from './components/chat/ChatWindow';

// Layouts
import PublicLayout from './layouts/PublicLayout';
import AuthLayout from './layouts/AuthLayout';
import UserDashboardLayout from './layouts/UserDashboardLayout';
import AdminDashboardLayout from './layouts/AdminDashboardLayout';

// Public Pages
import HomePage from './pages/HomePage';
import PropertiesPage from './pages/PropertiesPage';
import PropertyDetailsPage from './pages/PropertyDetailsPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import NotFoundPage from './pages/NotFoundPage';


// Auth Pages
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';

// User Dashboard Pages
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import FavoritesPage from './pages/FavoritesPage';
import MessagesPage from './pages/MessagesPage';
import MyPropertiesPage from './pages/MyPropertiesPage';
import CreatePropertyPage from './pages/CreatePropertyPage';
import EditPropertyPage from './pages/EditPropertyPage';
import MyInterestsPage from './pages/MyInterestsPage';
import PropertyInterestsPage from './pages/PropertyInterestsPage';
import NotificationsPage from './pages/NotificationsPage';
import UserSettingsPage from './pages/UserSettingsPage';
import ConversationsPage from './pages/ConversationsPage';

// Admin Dashboard Pages
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminPropertiesPage from './pages/admin/AdminPropertiesPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';
import AdminCitiesPage from './pages/admin/AdminCitiesPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';

import { ChatBubbleLeftEllipsisIcon } from '@heroicons/react/24/solid';

export default function App() {
  const [isChatOpen, setIsChatOpen] = useState(false);

  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Routes */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/properties" element={<PropertiesPage />} />
            <Route path="/properties/:id" element={<PropertyDetailsPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            
            {/* Legacy redirects */}
            <Route path="/dashboard" element={<Navigate to="/user/dashboard" replace />} />
            <Route path="/profile" element={<Navigate to="/user/profile" replace />} />
            <Route path="/settings" element={<Navigate to="/user/settings" replace />} />
            <Route path="/favorites" element={<Navigate to="/user/favorites" replace />} />
            <Route path="/messages" element={<Navigate to="/user/messages" replace />} />
            <Route path="/my-properties" element={<Navigate to="/user/properties" replace />} />
            <Route path="/properties/create" element={<Navigate to="/user/properties/create" replace />} />
            
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          {/* Auth Routes */}
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
          </Route>

          {/* User Dashboard Routes */}
          <Route path="/user" element={
            <ProtectedRoute>
              <UserDashboardLayout />
            </ProtectedRoute>
          }>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="favorites" element={<FavoritesPage />} />
            <Route path="messages" element={<MessagesPage />} />
            <Route path="properties" element={<MyPropertiesPage />} />
            <Route path="properties/create" element={<CreatePropertyPage />} />
            <Route path="properties/:id/edit" element={<EditPropertyPage />} />
            <Route path="interests" element={<MyInterestsPage />} />
            <Route path="property-interests" element={<PropertyInterestsPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="settings" element={<UserSettingsPage />} />
            <Route path="conversations" element={<ConversationsPage />} />
          </Route>

          {/* Admin Dashboard Routes */}
          <Route path="/admin" element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboardLayout />
            </ProtectedRoute>
          }>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboardPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="properties" element={<AdminPropertiesPage />} />
            <Route path="reports" element={<AdminReportsPage />} />
            <Route path="cities" element={<AdminCitiesPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
          </Route>
        </Routes>

        {/* Floating Chat Button (Global) */}
        <button
          onClick={() => setIsChatOpen(true)}
          className="fixed bottom-6 left-6 bg-blue-600 text-white p-4 rounded-full shadow-xl hover:bg-blue-700 transition-transform hover:scale-105 z-40 flex items-center gap-2"
        >
          <ChatBubbleLeftEllipsisIcon className="w-6 h-6" />
          <span className="font-medium hidden sm:block">تواصل معنا</span>
        </button>

        {/* Floating Chat Window */}
        {isChatOpen && (
          <div className="fixed bottom-24 left-6 w-[350px] h-[500px] bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-200 z-50 flex flex-col animate-in slide-in-from-bottom-10 fade-in duration-300">
            <ChatWindow 
              conversationId="demo-123" 
              onClose={() => setIsChatOpen(false)} 
            />
          </div>
        )}

        <Toaster position="top-center" />
      </AuthProvider>
    </BrowserRouter>
  );
}
