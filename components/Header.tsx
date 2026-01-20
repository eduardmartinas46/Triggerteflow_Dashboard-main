import React from 'react';
import { Menu, Bell } from 'lucide-react';

interface HeaderProps {
  title: string;
  toggleSidebar: () => void;
}

const Header: React.FC<HeaderProps> = ({ title, toggleSidebar }) => {
  return (
    <header className="h-16 flex items-center justify-between px-6 bg-white/80 dark:bg-brand-secondary/80 backdrop-blur-md sticky top-0 z-40 border-b border-gray-200 dark:border-gray-800 md:hidden">
      <div className="flex items-center gap-4">
        <button 
          onClick={toggleSidebar}
          className="p-2 -ml-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
        >
          <Menu size={24} />
        </button>
        <h1 className="font-semibold text-lg text-gray-900 dark:text-white">{title}</h1>
      </div>
      <button className="relative p-2 text-gray-500 dark:text-gray-400 hover:text-brand-blue transition-colors">
        <Bell size={20} />
        <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border border-white dark:border-brand-secondary"></span>
      </button>
    </header>
  );
};

export default Header;