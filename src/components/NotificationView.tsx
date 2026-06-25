import React, { useState } from 'react';
import { collection, addDoc, deleteDoc, doc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Notification, Band } from '../types';
import { Bell, ShieldAlert, Send, Trash2, Calendar, Megaphone, Check, X, AlertTriangle, MessageSquare } from 'lucide-react';

interface NotificationViewProps {
  notifications: Notification[];
  bands: Band[];
  userRole: 'guest' | 'band' | 'admin';
  userBandId?: string;
  refreshData: () => Promise<void>;
}

export default function NotificationView({
  notifications,
  bands,
  userRole,
  userBandId,
  refreshData,
}: NotificationViewProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formTitle, setFormTitle] = useState('');
  const [formMessage, setFormMessage] = useState('');
  const [formTarget, setFormTarget] = useState('all'); // 'all' or specific band.id
  const [loading, setLoading] = useState(false);

  // Filter notifications: Show if targeted to 'all' or specifically to the logged-in band
  const visibleNotifications = notifications
    .filter((n) => {
      if (userRole === 'admin') return true; // admin sees everything
      if (userRole === 'band') {
        return n.targetBandId === 'all' || n.targetBandId === userBandId;
      }
      return n.targetBandId === 'all'; // guests see public ones
    })
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp)); // Newest first

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle || !formMessage) return;

    setLoading(true);
    try {
      const notificationData = {
        title: formTitle,
        message: formMessage,
        targetBandId: formTarget,
        timestamp: new Date().toISOString(),
      };

      await addDoc(collection(db, 'notifications'), notificationData);
      await refreshData();

      // Reset form
      setFormTitle('');
      setFormMessage('');
      setFormTarget('all');
      setIsFormOpen(false);
    } catch (err) {
      console.error('Error publishing notification:', err);
      alert('Klarte ikke sende varsel.');
      handleFirestoreError(err, OperationType.CREATE, 'notifications');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Er du sikker på at du vil slette dette varselet?')) return;

    try {
      await deleteDoc(doc(db, 'notifications', id));
      await refreshData();
    } catch (err) {
      console.error('Error deleting notification:', err);
      alert('Klarte ikke slette varsel.');
      handleFirestoreError(err, OperationType.DELETE, `notifications/${id}`);
    }
  };

  const getTargetLabel = (targetId: string) => {
    if (targetId === 'all') return 'Alle deltakere';
    const targetBand = bands.find((b) => b.id === targetId);
    return targetBand ? `Kun: ${targetBand.name}` : 'Spesifikt korps';
  };

  const formatDate = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleString('no-NO', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="flex flex-col space-y-4 pb-20">
      {/* Title section with nice explanation of push alerts */}
      <div className="bg-gradient-to-br from-blue-50/50 to-white border border-slate-200 p-4 rounded-2xl flex items-start space-x-3 shadow-sm">
        <div className="p-2.5 bg-blue-50 border border-blue-100 text-[#004a99] rounded-xl shrink-0">
          <Megaphone className="w-5 h-5 animate-pulse" />
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-slate-900">Viktige Festivalvarsler</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Her vises direktesendte meldinger fra arrangøren. Logg inn som korps for å motta målrettede instrukser til din reiseleder.
          </p>
        </div>
      </div>

      {/* Admin Broadcast Button */}
      {userRole === 'admin' && (
        <button
          onClick={() => setIsFormOpen(true)}
          id="send-push-btn"
          className="w-full bg-[#004a99] hover:bg-[#003d80] active:bg-[#003366] text-white font-bold py-2.5 px-4 rounded-xl flex items-center justify-center space-x-2 text-xs uppercase tracking-wider transition-all duration-300 shadow-md shadow-[#004a99]/10"
        >
          <Send className="w-4 h-4" />
          <span>Send nytt push-varsel</span>
        </button>
      )}

      {/* Notifications List */}
      <div className="space-y-3">
        {visibleNotifications.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-sm">
            Ingen varsler sendt ennå.
          </div>
        ) : (
          visibleNotifications.map((n) => (
            <div
              key={n.id}
              id={`notification-card-${n.id}`}
              className={`border border-slate-200 rounded-xl p-4 bg-white hover:border-slate-300 transition-all duration-200 relative shadow-sm ${
                n.targetBandId !== 'all' ? 'border-blue-200 bg-blue-50/20' : ''
              }`}
            >
              {/* Category flag */}
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] text-slate-400 font-mono">
                  {formatDate(n.timestamp)}
                </span>
                
                {userRole === 'admin' && (
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-50 border border-blue-100 text-[#004a99] uppercase">
                    {getTargetLabel(n.targetBandId)}
                  </span>
                )}
                {userRole === 'band' && n.targetBandId !== 'all' && (
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 uppercase tracking-wide">
                    Privat varsel til dere
                  </span>
                )}
              </div>

              <h4 className="text-sm font-bold text-slate-900 mb-1 pr-6 flex items-center space-x-1.5">
                {n.targetBandId !== 'all' ? (
                  <ShieldAlert className="w-4 h-4 text-[#004a99] shrink-0" />
                ) : (
                  <Bell className="w-4 h-4 text-amber-500 shrink-0" />
                )}
                <span>{n.title}</span>
              </h4>

              <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line pr-4">
                {n.message}
              </p>

              {/* Delete button for Admin */}
              {userRole === 'admin' && (
                <button
                  onClick={() => handleDelete(n.id)}
                  id={`delete-notification-btn-${n.id}`}
                  className="absolute top-3 right-3 text-slate-400 hover:text-red-500 p-1 rounded-lg hover:bg-slate-100 transition-colors"
                  title="Slett varsel"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))
        )}
      </div>

      {/* Form Overlay Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md overflow-hidden flex flex-col shadow-2xl">
            {/* Modal Header */}
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50 text-slate-900">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Send push-varsel til deltakere
              </h3>
              <button
                onClick={() => setIsFormOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handlePublish} className="p-4 space-y-4 text-slate-800">
              <div>
                <label className="block text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1.5">
                  Mottaker (Målgruppe)
                </label>
                <select
                  value={formTarget}
                  onChange={(e) => setFormTarget(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#004a99] focus:bg-white"
                >
                  <option value="all">Alle deltakere (Offentlig)</option>
                  <optgroup label="Spesifikt korps (Sendes kun til reiseleder)">
                    {bands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.origin})
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div>
                <label className="block text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1.5">
                  Varsel Tittel *
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="F.eks. Endring i paraderute fredag"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#004a99] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1.5">
                  Meldingsinnhold *
                </label>
                <textarea
                  required
                  value={formMessage}
                  onChange={(e) => setFormMessage(e.target.value)}
                  placeholder="Skriv beskjeden din her. Dette vil dukke opp øyeblikkelig på deltakernes mobilskjermer..."
                  rows={4}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#004a99] focus:bg-white resize-none"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#004a99] hover:bg-[#003d80] text-white font-bold py-2.5 px-4 rounded-xl flex items-center justify-center space-x-2 text-xs tracking-wider uppercase transition-all duration-300 shadow-md shadow-[#004a99]/10"
                >
                  <Send className="w-4 h-4" />
                  <span>{loading ? 'Sender...' : 'Send push-varsel'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
