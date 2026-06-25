import React from 'react';
import { Calendar, Users, Bell, MessageSquare, ShieldAlert } from 'lucide-react';

interface BottomNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  userRole: 'guest' | 'band' | 'admin';
  hasUnreadMessages?: boolean;
  hasUnreadNotifications?: boolean;
}

export default function BottomNav({
  activeTab,
  setActiveTab,
  userRole,
  hasUnreadMessages = false,
  hasUnreadNotifications = false,
}: BottomNavProps) {
  const tabs = [
    { id: 'program', label: 'Program', icon: Calendar },
    { id: 'bands', label: 'Deltakere', icon: Users },
    { id: 'notifications', label: 'Varsler', icon: Bell, badge: hasUnreadNotifications },
  ];

  if (userRole === 'band') {
    tabs.push({ id: 'chat', label: 'Chat', icon: MessageSquare, badge: hasUnreadMessages });
    tabs.push({ id: 'profile', label: 'Min Side', icon: Users });
  } else if (userRole === 'admin') {
    tabs.push({ id: 'admin-chat', label: 'Innboks', icon: MessageSquare, badge: hasUnreadMessages });
    tabs.push({ id: 'admin-panel', label: 'Admin', icon: ShieldAlert });
  } else {
    tabs.push({ id: 'login', label: 'Logg inn', icon: MessageSquare });
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white border-t border-slate-200 px-2 py-2 flex justify-around items-center z-40 shadow-[0_-4px_12px_rgba(0,0,0,0.05)] rounded-t-2xl">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            id={`nav-btn-${tab.id}`}
            onClick={() => setActiveTab(tab.id)}
            className={`relative flex flex-col items-center justify-center py-1.5 px-3.5 rounded-xl transition-all duration-300 ${
              isActive
                ? 'text-[#004a99] bg-slate-100 scale-105 font-semibold'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50/50'
            }`}
          >
            <div className="relative">
              <Icon className="w-5 h-5 mb-0.5" />
              {tab.badge && (
                <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500"></span>
                </span>
              )}
            </div>
            <span className="text-[10px] font-medium tracking-tight mt-0.5">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
