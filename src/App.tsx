import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { DashboardLayout } from './components/layout/Dashboard';

import { Landing } from './pages/Landing';
import { Login } from './pages/auth/Login';
import { Register } from './pages/auth/Register';
import { ForgotPassword } from './pages/auth/ForgotPassword';
import { ProfileSettings } from './pages/settings/ProfileSettings';
import { EventsList } from './pages/events/EventsList';
import { EventForm } from './pages/events/EventForm';
import { EventDetail } from './pages/events/EventDetail';
import { GuestsList } from './pages/events/GuestsList';
import { TablesList } from './pages/events/TablesList';
import { CheckIn } from './pages/events/CheckIn';
import { Communications } from './pages/events/Communications';
import { PublicRSVP } from './pages/public/PublicRSVP';
import { PublicEvent } from './pages/public/PublicEvent';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          <Route path="/rsvp/:token" element={<PublicRSVP />} />
          <Route path="/e/:slug" element={<PublicEvent />} />

          <Route path="/dashboard" element={
            <ProtectedRoute>
              <DashboardLayout>
                <EventsList />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/settings" element={
            <ProtectedRoute>
              <DashboardLayout>
                <ProfileSettings />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/events/new" element={
            <ProtectedRoute>
              <DashboardLayout>
                <EventForm />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/events/:id" element={
            <ProtectedRoute>
              <DashboardLayout>
                <EventDetail />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/events/:id/edit" element={
            <ProtectedRoute>
              <DashboardLayout>
                <EventForm />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/events/:id/guests" element={
            <ProtectedRoute>
              <DashboardLayout>
                <GuestsList />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/events/:id/tables" element={
            <ProtectedRoute>
              <DashboardLayout>
                <TablesList />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/events/:id/checkin" element={
            <ProtectedRoute>
              <DashboardLayout>
                <CheckIn />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/events/:id/communications" element={
            <ProtectedRoute>
              <DashboardLayout>
                <Communications />
              </DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
