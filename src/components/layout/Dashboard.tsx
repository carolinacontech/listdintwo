import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Calendar, Users, LayoutDashboard, Settings, LogOut, Sparkles
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../ui/Button';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const { organizer, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const navItems = [
    { path: '/dashboard', label: 'Events', icon: LayoutDashboard },
    { path: '/settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-brand-dark">
      <nav className="fixed top-0 left-0 right-0 z-50 bg-brand-dark/95 backdrop-blur-sm border-b border-brand-gold/10">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/dashboard" className="flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-brand-gold" />
            <span className="text-xl font-serif text-brand-gold">ListdIn</span>
          </Link>

          <div className="flex items-center gap-6">
            <div className="hidden sm:flex items-center gap-1">
              {navItems.map(item => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link key={item.path} to={item.path}>
                    <Button variant={isActive ? 'secondary' : 'ghost'} size="sm">
                      <Icon className="w-4 h-4 mr-2" />
                      {item.label}
                    </Button>
                  </Link>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden md:block text-right">
                <div className="text-sm text-brand-cream">{organizer?.full_name}</div>
                <div className="text-xs text-brand-cream/60">
                  {organizer?.organization || 'Personal'}
                </div>
              </div>
              <button
                onClick={handleSignOut}
                className="p-2 hover:bg-brand-dark-light rounded-lg transition-colors"
                title="Sign out"
              >
                <LogOut className="w-4 h-4 text-brand-cream/60" />
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="pt-16 pb-8">
        {children}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-brand-dark/95 backdrop-blur-sm border-t border-brand-gold/10 sm:hidden">
        <div className="flex items-center justify-around py-2">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = location.pathname.startsWith(item.path);
            return (
              <Link key={item.path} to={item.path}>
                <Button
                  variant={isActive ? 'secondary' : 'ghost'}
                  size="sm"
                  className="flex flex-col items-center gap-0.5 p-2"
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-xs">{item.label}</span>
                </Button>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
