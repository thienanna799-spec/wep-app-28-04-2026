import React from 'react';
import { LogOut, Bell } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { UserProfile } from '../../types/user.types';
import { logout } from '../../services/authService';

interface HeaderProps {
  profile: UserProfile;
  title: string;
}

const LANGUAGES = [
  { code: 'vi', label: 'Tiếng Việt', flag: '🇻🇳' },
  { code: 'en', label: 'English', flag: '🇬🇧' },
  { code: 'tl', label: 'Filipino', flag: '🇵🇭' },
];

const Header: React.FC<HeaderProps> = ({ profile, title }) => {
  const { i18n, t } = useTranslation();

  const currentIndex = LANGUAGES.findIndex(l => l.code === i18n.language);
  const currentLang = LANGUAGES[currentIndex >= 0 ? currentIndex : 0];

  // One-click cycle: VI → EN → TL → VI
  const cycleLang = () => {
    const nextIndex = (currentIndex + 1) % LANGUAGES.length;
    const nextLang = LANGUAGES[nextIndex];
    i18n.changeLanguage(nextLang.code);
    localStorage.setItem('lang', nextLang.code);
  };

  return (
    <header className="h-16 bg-white border-b border-gray-200 px-6 flex items-center justify-between sticky top-0 z-30">
      <h1 className="text-xl font-bold text-gray-900">{title}</h1>
      
      <div className="flex items-center gap-2">
        {/* One-click language cycle button */}
        <button
          onClick={cycleLang}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-full border border-gray-200 hover:bg-blue-50 hover:border-blue-200 active:scale-95 transition-all cursor-pointer select-none"
          title={`${currentLang.label} — Click to switch`}
        >
          <span className="text-base leading-none">{currentLang.flag}</span>
          <span className="text-gray-700 font-extrabold tracking-wide">{currentLang.code.toUpperCase()}</span>
        </button>

        <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-lg transition-colors relative">
          <Bell className="w-5 h-5" />
          <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
        </button>
        
        <div className="h-8 w-px bg-gray-200"></div>
        
        <div className="flex items-center gap-2">
          {/* Avatar only — name/role already shown in sidebar */}
          <div className="w-9 h-9 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold text-sm">
            {profile.avatar ? (
              <img src={profile.avatar} alt={profile.name} className="w-full h-full rounded-full object-cover" />
            ) : (
              profile.name[0].toUpperCase()
            )}
          </div>
          <button 
            onClick={logout}
            className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
            title={t('auth.logout')}
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
