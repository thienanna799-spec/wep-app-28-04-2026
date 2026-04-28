import React from 'react';
import { NavLink } from 'react-router-dom';
import { LogOut, X } from 'lucide-react';
import { SIDEBAR_CONFIG } from '../../config/sidebar';
import { UserProfile } from '../../types/user.types';
import { ROLE_LABELS } from '../../utils/constants';

interface SidebarProps {
  profile: UserProfile;
  isOpen: boolean;
  onClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ profile, isOpen, onClose }) => {
  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside className={`
        fixed lg:static inset-y-0 left-0 z-50
        w-56 bg-slate-900 text-white flex flex-col
        transition-transform duration-300 lg:translate-x-0
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Logo */}
        <div className="h-16 flex items-center justify-center px-6 bg-white">
          <img 
            src="https://lh3.googleusercontent.com/d/1z8H8EFylPDsYjmuZvG8F8REP5dzOgcKw" 
            alt="Logo" 
            className="h-16 w-auto object-contain"
            referrerPolicy="no-referrer"
          />
          <button onClick={onClose} className="lg:hidden absolute right-4 p-1 text-slate-500 hover:text-slate-900">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-6 px-3 space-y-1 custom-scrollbar">
          {SIDEBAR_CONFIG.filter(item => {
            // @ts-ignore
            if (!item.roles) return true;
            // @ts-ignore
            return item.roles.includes(profile.role);
          }).map((item) => (
            <NavLink
              key={item.id}
              to={item.path}
              onClick={() => {
                if (window.innerWidth < 1024) onClose();
              }}
              className={({ isActive }) => `
                flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200
                ${isActive 
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }
              `}
            >
              <item.icon className="w-5 h-5 shrink-0" />
              <span className="font-medium">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* User Footer */}
        <div className="p-4 bg-slate-950/30 border-t border-slate-800">
          <div className="flex items-center gap-3 px-2">
            <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center overflow-hidden shrink-0 border border-slate-700">
              {profile.avatar ? (
                <img src={profile.avatar} alt={profile.name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-slate-300 font-bold">{profile.name[0].toUpperCase()}</span>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold truncate text-slate-100">{profile.name}</p>
              <p className="text-xs text-slate-500 truncate">{ROLE_LABELS[profile.role as keyof typeof ROLE_LABELS]}</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
