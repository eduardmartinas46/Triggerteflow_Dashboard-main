
import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './components/views/Dashboard';
import ReimbursementHunter from './components/views/ReimbursementHunter';
import ProfitSentinel from './components/views/ProfitSentinel';
import ConversionScout from './components/views/ConversionScout';
import WeeklyReports from './components/views/WeeklyReports';
import Settings from './components/views/Settings';
import ResetPassword from './components/views/ResetPassword';
import Login from './components/views/Login';
import { ViewState } from './types';
import { ToolDataProvider } from './contexts/ToolDataContext';
import { SettingsProvider } from './contexts/SettingsContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { supabase } from './lib/supabase';
import { Loader2, Menu } from 'lucide-react';

const AuthenticatedApp: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewState>('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { user, isLoading } = useAuth();

  // Listen for navigation events
  useEffect(() => {
    const handleNavigation = (e: CustomEvent<string>) => {
      setCurrentView(e.detail as ViewState);
    };

    window.addEventListener('navigate', handleNavigation as EventListener);
    return () => {
      window.removeEventListener('navigate', handleNavigation as EventListener);
    };
  }, []);

  // Listen for password recovery event
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setCurrentView('reset-password');
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-brand-navy flex items-center justify-center">
        <Loader2 size={40} className="animate-spin text-brand-blue" />
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return <Dashboard setCurrentView={setCurrentView} />;
      case 'reimbursement':
        return <ReimbursementHunter />;
      case 'profit':
        return <ProfitSentinel />;
      case 'conversion':
        return <ConversionScout />;
      case 'reports':
        return <WeeklyReports />;
      case 'settings':
        return <Settings />;
      case 'reset-password':
        return <ResetPassword />;
      default:
        return <Dashboard setCurrentView={setCurrentView} />;
    }
  };

  const getPageTitle = () => {
    switch (currentView) {
      case 'dashboard': return 'Dashboard';
      case 'reimbursement': return 'Reimbursement Hunter';
      case 'profit': return 'Profit Sentinel';
      case 'conversion': return 'Conversion Scout';
      case 'reports': return 'Weekly Reports';
      case 'settings': return 'Settings';
      case 'reset-password': return 'Reset Password';
      default: return 'Triggertheflow';
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-brand-navy">
      <Sidebar
        currentView={currentView}
        setCurrentView={setCurrentView}
        isOpen={isMobileMenuOpen}
        closeMobileMenu={() => setIsMobileMenuOpen(false)}
      />

      {/* Overlay for mobile sidebar */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden backdrop-blur-sm"
          onClick={() => setIsMobileMenuOpen(false)}
        ></div>
      )}

      <div className="flex-1 flex flex-col overflow-hidden md:ml-[260px]">
        <Header
          title={getPageTitle()}
          toggleSidebar={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        />

        <main className="flex-1 overflow-y-auto p-6">
          {renderView()}
        </main>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <SettingsProvider>
        <ToolDataProvider>
          <AuthenticatedApp />
        </ToolDataProvider>
      </SettingsProvider>
    </AuthProvider>
  );
};

export default App;