import React, { useState, useEffect, useRef } from 'react';
import { LayoutGrid, DollarSign, ShieldCheck, Rocket, Inbox, Infinity, Moon, Sun, X, Settings as SettingsIcon, LogOut } from 'lucide-react';
import { ViewState, NavItem } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { useSettings } from '../contexts/SettingsContext';
import { createClientSupabase } from '../lib/clientSupabase';

interface SidebarProps {
  currentView: ViewState;
  setCurrentView: (view: ViewState) => void;
  isOpen: boolean;
  closeMobileMenu: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  setCurrentView,
  isOpen,
  closeMobileMenu
}) => {
  const { user, signOut } = useAuth();
  const { settings, hasSupabaseConfig, toggleTheme } = useSettings();
  const [pendingReportsCount, setPendingReportsCount] = useState(0);
  const prevCountRef = useRef(pendingReportsCount);

  // Derived theme state for UI
  const isDark = settings.theme === 'dark';

  // Fetch pending count logic
  useEffect(() => {
    let mounted = true;

    const fetchPendingCount = async () => {
      // If we don't have config, count is 0
      if (!hasSupabaseConfig || !settings.clientSupabaseUrl || !settings.clientSupabaseKey) {
        if (mounted) setPendingReportsCount(0);
        return;
      }

      try {
        const clientSupabase = createClientSupabase(
          settings.clientSupabaseUrl,
          settings.clientSupabaseKey
        );

        // Count pending reports
        // We select 'id' and 'head: true' to just get the count without data
        const { count, error } = await clientSupabase
          .from('weekly_reports')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'pending');

        if (!error && count !== null && mounted) {
          setPendingReportsCount(count);
        }
      } catch (err) {
        console.error('Failed to fetch pending reports count:', err);
      }
    };

    // Fetch immediately
    fetchPendingCount();

    // Check every 10 seconds
    const interval = setInterval(fetchPendingCount, 10000);

    // Listen for updates from other components (WeeklyReports updating status)
    // ADDED DELAY: Wait 500ms to allow DB updates to propagate/settle
    const handleUpdate = () => {
      setTimeout(fetchPendingCount, 500);
    };

    window.addEventListener('reports-updated', handleUpdate);

    return () => {
      mounted = false;
      clearInterval(interval);
      window.removeEventListener('reports-updated', handleUpdate);
    };
  }, [hasSupabaseConfig, settings.clientSupabaseUrl, settings.clientSupabaseKey]);

  // Dispatch event when count changes (to notify WeeklyReports if needed)
  useEffect(() => {
    if (pendingReportsCount !== prevCountRef.current) {
      prevCountRef.current = pendingReportsCount;
      window.dispatchEvent(new Event('reports-count-changed'));
    }
  }, [pendingReportsCount]);

  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutGrid size={20} /> },
    { id: 'reimbursement', label: 'Reimbursement Hunter', icon: <DollarSign size={20} /> },
    { id: 'profit', label: 'Profit Sentinel', icon: <ShieldCheck size={20} /> },
    { id: 'conversion', label: 'Conversion Scout', icon: <Rocket size={20} /> },
    { id: 'reports', label: 'Weekly Reports', icon: <Inbox size={20} /> },
    { id: 'settings', label: 'Settings', icon: <SettingsIcon size={20} /> },
  ];

  const sidebarClasses = `
    fixed inset-y-0 left-0 z-50 w-[260px] transform transition-transform duration-300 ease-in-out
    bg-white dark:bg-brand-secondary border-r border-gray-200 dark:border-gray-800
    flex flex-col
    ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
  `;

  return (
    <aside className={sidebarClasses}>
      {/* Header / Logo */}
      {/* Header / Logo */}
      <div className="flex flex-col px-5 py-6 border-b border-gray-100 dark:border-gray-800 bg-white dark:bg-black/20">

        {/* Main Brand with Logo */}
        <div className="flex items-center gap-2.5 mb-5">
          <div className="p-2 rounded-xl bg-gradient-to-br from-brand-cyan to-brand-blue shadow-lg shadow-brand-blue/20">
            <Infinity className="text-white" size={18} />
          </div>
          <span className="font-bold text-sm tracking-widest text-gray-500 dark:text-gray-400 uppercase">
            TRIGGERTHEFLOW
          </span>
        </div>

        {/* Custom Company Branding */}
        {settings.company_name ? (
          <div className="relative group">
            {/* Glow Effect */}
            <div className="absolute -inset-0.5 bg-gradient-to-r from-brand-cyan via-brand-blue to-purple-600 rounded-xl blur opacity-20 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>

            {/* Content Card */}
            <div className="relative p-4 rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800">
              <div className="text-[10px] font-bold text-brand-blue dark:text-brand-cyan uppercase tracking-wider mb-1">
                Exclusively For
              </div>
              <div className="font-black text-xl leading-tight bg-clip-text text-transparent bg-gradient-to-br from-gray-900 via-gray-700 to-gray-800 dark:from-white dark:via-gray-100 dark:to-gray-400 break-words overflow-wrap-anywhere drop-shadow-sm">
                {settings.company_name}
              </div>
            </div>
          </div>
        ) : (
          <div className="px-1">
            <span className="font-bold text-2xl tracking-tight bg-gradient-to-r from-brand-cyan to-brand-blue bg-clip-text text-transparent">
              Dashboard
            </span>
          </div>
        )}

        <button
          onClick={closeMobileMenu}
          className="md:hidden absolute right-4 top-6 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
        >
          <X size={24} />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-6 px-3 space-y-1">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => {
              setCurrentView(item.id);
              closeMobileMenu();
            }}
            className={`
              w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 relative
              ${currentView === item.id
                ? 'bg-gradient-to-r from-brand-cyan to-brand-blue text-white shadow-lg shadow-brand-blue/20'
                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/50 hover:text-brand-blue dark:hover:text-brand-cyan'}
            `}
          >
            {item.icon}
            <span className="flex-1 text-left">{item.label}</span>

            {/* Notification Badge for Reports */}
            {item.id === 'reports' && pendingReportsCount > 0 && (
              <span className={`
                flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-xs font-bold transition-all
                ${currentView === item.id
                  ? 'bg-white text-brand-blue'
                  : 'bg-red-500 text-white shadow-sm'}
              `}>
                {pendingReportsCount}
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* Footer / Theme Toggle & Logout */}
      <div className="p-4 border-t border-gray-100 dark:border-gray-800 space-y-3">
        <button
          onClick={toggleTheme}
          className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-800/50 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          <span className="text-sm font-medium">
            {isDark ? 'Dark Mode' : 'Light Mode'}
          </span>
          {isDark ? <Moon size={18} className="text-brand-cyan" /> : <Sun size={18} className="text-orange-400" />}
        </button>

        {user && (
          <div className="space-y-2">
            <div className="px-4 py-2 text-xs text-gray-500 dark:text-gray-400 truncate">
              {user.email}
            </div>
            <button
              onClick={signOut}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all"
            >
              <LogOut size={20} />
              Sign Out
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};

export default Sidebar;