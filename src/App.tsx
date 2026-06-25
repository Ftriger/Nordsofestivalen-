import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy, getDocs } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { seedDatabaseIfNeeded, forceResetAndSeed } from './utils/seed';
import { Event, Band, Notification, UserSession } from './types';
import Header from './components/Header';
import BottomNav from './components/BottomNav';
import ProgramView from './components/ProgramView';
import BandsView from './components/BandsView';
import NotificationView from './components/NotificationView';
import ChatView from './components/ChatView';
import ProfileView from './components/ProfileView';
import LoginView from './components/LoginView';
import { Bell, X, Compass, Radio, MessageCircle, Volume2, Shield } from 'lucide-react';

export default function App() {
  const [events, setEvents] = useState<Event[]>([]);
  const [bands, setBands] = useState<Band[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [userSession, setUserSession] = useState<UserSession | null>(null);
  const [activeTab, setActiveTab] = useState<string>('program');
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);

  const handleForceResetSeed = async () => {
    if (!confirm('Er du sikker på at du vil gjenopprette standard festivaldata? Dette vil tilbakestille alt til de 2 avdelingene og korpsene.')) return;
    setResetting(true);
    try {
      await forceResetAndSeed(db);
      alert('Suksess! Databasen er tilbakestilt med Avdeling I & II festivaldata.');
    } catch (e) {
      console.error(e);
      alert('Klarte ikke å tilbakestille data.');
    } finally {
      setResetting(false);
    }
  };

  // Push notifications queue (for active alert popup)
  const [activeAlert, setActiveAlert] = useState<Notification | null>(null);
  const [lastNotificationId, setLastNotificationId] = useState<string | null>(null);

  // Load user session from localStorage on mount
  useEffect(() => {
    const savedSession = localStorage.getItem('nordsoe_session');
    if (savedSession) {
      try {
        setUserSession(JSON.parse(savedSession));
      } catch (e) {
        console.error('Error parsing session', e);
      }
    }
  }, []);

  // Sync data from Firestore on mount
  useEffect(() => {
    const initData = async () => {
      // 1. Seed database with default events/bands if completely empty
      await seedDatabaseIfNeeded(db);

      // 2. Setup real-time listeners for events
      const unsubscribeEvents = onSnapshot(collection(db, 'events'), (snapshot) => {
        const loadedEvents: Event[] = [];
        snapshot.forEach((doc) => {
          loadedEvents.push({ id: doc.id, ...doc.data() } as Event);
        });
        setEvents(loadedEvents);
      }, (error) => {
        handleFirestoreError(error, OperationType.LIST, 'events');
      });

      // 3. Setup real-time listeners for bands
      const unsubscribeBands = onSnapshot(collection(db, 'bands'), (snapshot) => {
        const loadedBands: Band[] = [];
        snapshot.forEach((doc) => {
          loadedBands.push({ id: doc.id, ...doc.data() } as Band);
        });
        setBands(loadedBands);
      }, (error) => {
        handleFirestoreError(error, OperationType.LIST, 'bands');
      });

      // 4. Setup real-time listeners for notifications (latest first)
      const unsubscribeNotifications = onSnapshot(
        query(collection(db, 'notifications'), orderBy('timestamp', 'desc')),
        (snapshot) => {
          const loadedNotifications: Notification[] = [];
          snapshot.forEach((doc) => {
            loadedNotifications.push({ id: doc.id, ...doc.data() } as Notification);
          });
          setNotifications(loadedNotifications);
          setLoading(false);
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, 'notifications');
        }
      );

      return () => {
        unsubscribeEvents();
        unsubscribeBands();
        unsubscribeNotifications();
      };
    };

    initData();
  }, []);

  // Monitor for newly created notifications to trigger a beautiful in-app "push notification" banner
  useEffect(() => {
    if (notifications.length === 0 || loading) return;

    const latest = notifications[0];
    
    // If it is a new notification that we haven't processed yet
    if (latest.id !== lastNotificationId) {
      setLastNotificationId(latest.id);

      // Check if it's targeted for this session's audience
      const isAudience =
        latest.targetBandId === 'all' ||
        (userSession?.role === 'band' && latest.targetBandId === userSession.bandId) ||
        userSession?.role === 'admin';

      // Avoid popping up old historic items when first loading the app
      const notificationTime = new Date(latest.timestamp).getTime();
      const isRecent = Date.now() - notificationTime < 10000; // Sent in the last 10 seconds

      if (isAudience && isRecent) {
        // Trigger the visual "push notification" banner alert!
        setActiveAlert(latest);
        
        // Play subtle custom audio indicator if desired (optional)
        try {
          const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
          const oscillator = audioCtx.createOscillator();
          const gainNode = audioCtx.createGain();
          oscillator.connect(gainNode);
          gainNode.connect(audioCtx.destination);
          oscillator.type = 'sine';
          oscillator.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
          gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
          oscillator.start();
          oscillator.stop(audioCtx.currentTime + 0.15);
        } catch (e) {
          // ignore audio context restrictions
        }

        // Auto dismiss after 6 seconds
        const timer = setTimeout(() => {
          setActiveAlert(null);
        }, 6000);
        return () => clearTimeout(timer);
      }
    }
  }, [notifications, lastNotificationId, userSession, loading]);

  const handleLoginSuccess = (session: UserSession) => {
    setUserSession(session);
    localStorage.setItem('nordsoe_session', JSON.stringify(session));
    if (session.role === 'admin') {
      setActiveTab('admin-panel');
    } else {
      setActiveTab('profile');
    }
  };

  const handleLogout = () => {
    setUserSession(null);
    localStorage.removeItem('nordsoe_session');
    setActiveTab('program');
  };

  const refreshData = async () => {
    // onSnapshot handles live refreshes automatically, but we keep this callback for compatibility
  };

  const getUnreadNotificationCount = () => {
    // simple indicator: count of all notifications in the last 24h
    const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
    return notifications.filter((n) => new Date(n.timestamp).getTime() > oneDayAgo).length;
  };

  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex flex-col items-center justify-center py-24 space-y-4 text-slate-500">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#004a99]"></div>
          <p className="text-xs font-semibold tracking-wider text-slate-600">Laster Nordsø Festival-app...</p>
        </div>
      );
    }

    switch (activeTab) {
      case 'program':
        return (
          <ProgramView
            events={events}
            bands={bands}
            userRole={userSession?.role || 'guest'}
            userBandId={userSession?.bandId}
            refreshData={refreshData}
          />
        );
      case 'bands':
        return (
          <BandsView
            bands={bands}
            events={events}
            userRole={userSession?.role || 'guest'}
            refreshData={refreshData}
          />
        );
      case 'notifications':
        return (
          <NotificationView
            notifications={notifications}
            bands={bands}
            userRole={userSession?.role || 'guest'}
            userBandId={userSession?.bandId}
            refreshData={refreshData}
          />
        );
      case 'login':
        return <LoginView onLoginSuccess={handleLoginSuccess} isLoading={loading} />;
      case 'profile':
        return userSession?.role === 'band' ? (
          <ProfileView
            bandId={userSession.bandId!}
            events={events}
            onLogout={handleLogout}
            refreshData={refreshData}
          />
        ) : (
          <LoginView onLoginSuccess={handleLoginSuccess} isLoading={loading} />
        );
      case 'chat':
        return userSession?.role === 'band' ? (
          <ChatView
            userRole="band"
            bandId={userSession.bandId}
            bandName={userSession.bandName}
            bands={bands}
          />
        ) : (
          <LoginView onLoginSuccess={handleLoginSuccess} isLoading={loading} />
        );
      case 'admin-chat':
        return userSession?.role === 'admin' ? (
          <ChatView userRole="admin" bands={bands} />
        ) : (
          <LoginView onLoginSuccess={handleLoginSuccess} isLoading={loading} />
        );
      case 'admin-panel':
        return userSession?.role === 'admin' ? (
          <div className="space-y-6 pb-20 text-slate-800">
            <div className="bg-gradient-to-br from-slate-50 to-blue-50/50 border border-slate-200 p-4 rounded-2xl flex items-start space-x-3 shadow-sm">
              <div className="p-2.5 bg-blue-50 border border-blue-200 text-[#004a99] rounded-xl shrink-0">
                <Shield className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900">Arrangør Konsoll</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Som administrator kan du legge til, redigere eller fjerne festivalens programposter, opprette nye korpsadganger og kringkaste push-varsler direkte til reiseleder-skjermene.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Hurtighandlinger</h4>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setActiveTab('program')}
                  className="bg-white border border-slate-200 hover:border-[#004a99]/40 p-4 rounded-xl text-left transition-all duration-200 group shadow-sm hover:shadow-md"
                >
                  <div className="text-xs font-bold text-slate-800 group-hover:text-[#004a99] transition-colors">Administrer Program</div>
                  <div className="text-[10px] text-slate-500 mt-1">Slett eller endre tider og steder for konserter.</div>
                </button>
                <button
                  onClick={() => setActiveTab('bands')}
                  className="bg-white border border-slate-200 hover:border-[#004a99]/40 p-4 rounded-xl text-left transition-all duration-200 group shadow-sm hover:shadow-md"
                >
                  <div className="text-xs font-bold text-slate-800 group-hover:text-[#004a99] transition-colors">Administrer Korps</div>
                  <div className="text-[10px] text-slate-500 mt-1">Legg til korps og generer adgangskoder.</div>
                </button>
                <button
                  onClick={() => setActiveTab('notifications')}
                  className="bg-white border border-slate-200 hover:border-[#004a99]/40 p-4 rounded-xl text-left transition-all duration-200 group shadow-sm hover:shadow-md"
                >
                  <div className="text-xs font-bold text-slate-800 group-hover:text-[#004a99] transition-colors">Send Push-varsler</div>
                  <div className="text-[10px] text-slate-500 mt-1">Kringkast viktige meldinger i sanntid.</div>
                </button>
                <button
                  onClick={() => setActiveTab('admin-chat')}
                  className="bg-blue-50/50 border border-blue-200 hover:border-[#004a99]/40 p-4 rounded-xl text-left transition-all duration-200 group shadow-sm hover:shadow-md"
                >
                  <div className="text-xs font-bold text-[#004a99]">Besvar meldinger</div>
                  <div className="text-[10px] text-blue-900/80 mt-1">Åpne meldingsinnboksen for å chatte live med korpsene.</div>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Systemvedlikehold</h4>
              <button
                onClick={handleForceResetSeed}
                disabled={resetting}
                className="w-full bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 py-3 px-4 rounded-xl flex items-center justify-center space-x-2 text-xs font-bold uppercase tracking-wider transition-all duration-300 shadow-sm"
              >
                <span>{resetting ? 'Nullstiller...' : 'Nullstill og gjenopprett standarddata'}</span>
              </button>
            </div>

            <button
              onClick={handleLogout}
              id="admin-logout-btn"
              className="w-full bg-white hover:bg-rose-50 text-red-600 border border-slate-200 hover:border-red-200 py-3 px-4 rounded-xl flex items-center justify-center space-x-2 text-xs font-semibold uppercase tracking-wider transition-colors"
            >
              <span>Avslutt Admin-sesjon</span>
            </button>
          </div>
        ) : (
          <LoginView onLoginSuccess={handleLoginSuccess} isLoading={loading} />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-0 sm:p-4 md:p-8 font-sans antialiased text-slate-800 selection:bg-blue-100 selection:text-[#004a99]">
      
      {/* Smartphone frame container for high-fidelity desktop view, native on small screens */}
      <div className="w-full max-w-md bg-slate-50 sm:rounded-[40px] sm:border-[8px] sm:border-slate-300 sm:aspect-[9/19.5] sm:h-[840px] flex flex-col relative overflow-hidden sm:shadow-[0_20px_50px_rgba(0,0,0,0.08)]">
        
        {/* Phone Notch/Speaker accent (only visible on desktop wrapper) */}
        <div className="hidden sm:block absolute top-0 left-1/2 -translate-x-1/2 h-6 w-32 bg-slate-200 rounded-b-xl z-50">
          <div className="absolute top-1.5 left-1/2 -translate-x-1/2 h-1 w-12 bg-slate-300 rounded-full"></div>
        </div>

        {/* Real-time Push alert banner popup */}
        {activeAlert && (
          <div className="absolute top-4 left-4 right-4 z-50 bg-white border border-slate-200 p-3 rounded-2xl shadow-xl animate-slide-down flex items-start space-x-3 backdrop-blur-md bg-white/95 text-slate-800">
            <div className="p-2 bg-red-50 text-red-600 border border-red-100 rounded-xl shrink-0">
              <Bell className="w-4 h-4 animate-bounce" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className="text-[9px] font-bold text-red-600 uppercase tracking-widest">Nordsø Push Varsel</span>
                <button onClick={() => setActiveAlert(null)} className="text-slate-400 hover:text-slate-800">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <h4 className="text-xs font-bold text-slate-950 truncate mt-0.5">{activeAlert.title}</h4>
              <p className="text-[10px] text-slate-500 truncate mt-0.5 leading-relaxed">{activeAlert.message}</p>
            </div>
          </div>
        )}

        {/* Main Header Component */}
        <Header
          userSession={userSession}
          onLogout={handleLogout}
          onLoginClick={() => setActiveTab('login')}
          unreadCount={getUnreadNotificationCount()}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
        />

        {/* Screen/Content Container */}
        <div className="flex-1 overflow-y-auto px-4 pt-16 pb-24 h-full scrollbar-none">
          {renderContent()}
        </div>

        {/* Bottom Tab Navigation Bar */}
        <BottomNav
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          userRole={userSession?.role || 'guest'}
          hasUnreadMessages={false} // can be wired up
          hasUnreadNotifications={getUnreadNotificationCount() > 0}
        />
      </div>
    </div>
  );
}
