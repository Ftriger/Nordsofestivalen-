import React from 'react';
import { UserSession } from '../types';
import { Bell, Key, LogOut, Shield, Compass, User } from 'lucide-react';

interface HeaderProps {
  userSession: UserSession | null;
  onLogout: () => void;
  onLoginClick: () => void;
  unreadCount: number;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export default function Header({
  userSession,
  onLogout,
  onLoginClick,
  unreadCount,
  activeTab,
  setActiveTab,
}: HeaderProps) {
  return (
    <header className="absolute top-0 left-0 right-0 h-16 bg-white border-b border-slate-200 px-4 flex items-center justify-between z-30 max-w-md mx-auto rounded-b-2xl shadow-sm">
      <div className="flex items-center space-x-2">
        {/* Nordsø Logo style icon */}
        <div className="w-8 h-8 bg-[#004a99] rounded-lg flex items-center justify-center shadow-md">
          <Compass className="w-5 h-5 text-white animate-spin-slow" />
        </div>
        
        <div>
          <h1 className="text-sm font-black text-[#004a99] tracking-wider uppercase font-display">
            Nordsø Festival
          </h1>
          <p className="text-[9px] text-slate-500 font-semibold uppercase tracking-widest">
            Eurotourist.no
          </p>
        </div>
      </div>

      <div className="flex items-center space-x-2.5">
        {/* Notification indicator icon */}
        <button
          onClick={() => setActiveTab('notifications')}
          id="header-notification-btn"
          className="p-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl relative transition-all duration-300 text-slate-600 hover:text-slate-900"
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-500 text-white font-extrabold text-[8px] h-4 w-4 rounded-full flex items-center justify-center ring-2 ring-white animate-pulse">
              {unreadCount}
            </span>
          )}
        </button>

        {/* User login / status indicator */}
        {userSession ? (
          <button
            onClick={() => setActiveTab(userSession.role === 'admin' ? 'admin-panel' : 'profile')}
            id="header-profile-btn"
            className="p-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl flex items-center space-x-1.5 text-[10px] font-semibold text-[#004a99] transition-all duration-300"
          >
            {userSession.role === 'admin' ? (
              <Shield className="w-3.5 h-3.5 text-[#004a99] shrink-0" />
            ) : (
              <User className="w-3.5 h-3.5 text-[#004a99] shrink-0" />
            )}
            <span className="max-w-[80px] truncate">
              {userSession.role === 'admin' ? 'Admin' : userSession.bandName}
            </span>
          </button>
        ) : (
          <button
            onClick={onLoginClick}
            id="header-login-btn"
            className="p-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-slate-300 rounded-xl text-slate-600 hover:text-slate-900 flex items-center space-x-1 text-xs font-semibold transition-all duration-300"
          >
            <Key className="w-4 h-4 text-[#004a99]" />
          </button>
        )}
      </div>
    </header>
  );
}
