import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Sidebar from './Sidebar';
import Header from './Header';
import { UserProfile } from '../../types/user.types';
import { SIDEBAR_CONFIG } from '../../config/sidebar';
import { Menu } from 'lucide-react';

interface AppLayoutProps {
  profile: UserProfile;
}

const AppLayout: React.FC<AppLayoutProps> = ({ profile }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const { t } = useTranslation();
  
  const currentNav = SIDEBAR_CONFIG.find(item => item.path === location.pathname);
  const pageTitle = currentNav ? t(currentNav.labelKey) : t('nav.dashboard');

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <Sidebar 
        profile={profile} 
        isOpen={sidebarOpen} 
        onClose={() => setSidebarOpen(false)} 
      />
      
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile Header Toggle */}
        <div className="lg:hidden h-16 px-4 flex items-center justify-between bg-white border-b border-gray-200">
          <img 
            src="https://lh3.googleusercontent.com/d/1z8H8EFylPDsYjmuZvG8F8REP5dzOgcKw" 
            alt="Logo" 
            className="h-10 w-auto object-contain"
            referrerPolicy="no-referrer"
          />
          <button onClick={() => setSidebarOpen(true)} className="p-2 text-gray-600">
            <Menu className="w-16 h-6" />
          </button>
        </div>

        <Header profile={profile} title={pageTitle} />
        
        <main className="flex-1 overflow-y-auto p-4 lg:p-8 custom-scrollbar">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
