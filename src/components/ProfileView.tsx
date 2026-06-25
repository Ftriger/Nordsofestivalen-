import React, { useState, useEffect } from 'react';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Band, Event } from '../types';
import { Users, LogOut, Edit2, Check, X, Phone, Mail, Globe, Sparkles, Calendar, BookOpen } from 'lucide-react';

interface ProfileViewProps {
  bandId: string;
  events: Event[];
  onLogout: () => void;
  refreshData: () => Promise<void>;
}

export default function ProfileView({ bandId, events, onLogout, refreshData }: ProfileViewProps) {
  const [band, setBand] = useState<Band | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);

  // Edit fields
  const [editContact, setEditContact] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editAbout, setEditAbout] = useState('');
  const [editMemberCount, setEditMemberCount] = useState(30);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchBandData = async () => {
      setLoading(true);
      try {
        const docRef = doc(db, 'bands', bandId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data() as Band;
          setBand(data);
          setEditContact(data.contactPerson);
          setEditPhone(data.phone || '');
          setEditEmail(data.email || '');
          setEditAbout(data.about || '');
          setEditMemberCount(data.memberCount || 30);
        }
      } catch (err) {
        console.error('Error fetching band profile:', err);
        handleFirestoreError(err, OperationType.GET, `bands/${bandId}`);
      } finally {
        setLoading(false);
      }
    };

    fetchBandData();
  }, [bandId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editContact) return;

    setSaving(true);
    try {
      const docRef = doc(db, 'bands', bandId);
      await updateDoc(docRef, {
        contactPerson: editContact,
        phone: editPhone,
        email: editEmail,
        about: editAbout,
        memberCount: Number(editMemberCount),
      });

      // Update local state
      if (band) {
        setBand({
          ...band,
          contactPerson: editContact,
          phone: editPhone,
          email: editEmail,
          about: editAbout,
          memberCount: Number(editMemberCount),
        });
      }

      await refreshData();
      setIsEditing(false);
    } catch (err) {
      console.error('Error updating band profile:', err);
      alert('Klarte ikke lagre endringer.');
      handleFirestoreError(err, OperationType.UPDATE, `bands/${bandId}`);
    } finally {
      setSaving(false);
    }
  };

  // Filter events for this band
  const mySchedule = events
    .filter((ev) => ev.bands && ev.bands.includes(bandId))
    .sort((a, b) => {
      const dayOrder: Record<string, number> = { Torsdag: 1, Fredag: 2, Lørdag: 3, Søndag: 4 };
      const dayDiff = dayOrder[a.day] - dayOrder[b.day];
      if (dayDiff !== 0) return dayDiff;
      return a.time.localeCompare(b.time);
    });

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20 text-slate-400">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-sky-400"></div>
        <span className="ml-3 text-xs">Henter din profil...</span>
      </div>
    );
  }

  if (!band) {
    return (
      <div className="text-center py-12 text-slate-500 text-sm">
        Fant ikke profil-data for ditt korps. Prøv å logge inn på nytt.
        <button onClick={onLogout} className="mt-4 block mx-auto bg-slate-900 border border-slate-800 p-2 rounded-xl text-xs text-white">Logg ut</button>
      </div>
    );
  }

  return (
    <div className="flex flex-col space-y-6 pb-20 text-slate-800">
      {/* Band Profile Banner Card */}
      <div className="bg-gradient-to-br from-blue-50/50 to-white border border-slate-200 p-4 rounded-2xl flex items-center space-x-4 shadow-sm">
        <div className="w-14 h-14 bg-slate-100 rounded-2xl border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
          {band.logoUrl ? (
            <img src={band.logoUrl} alt={band.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
          ) : (
            <Users className="w-6 h-6 text-[#004a99]" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center space-x-2 text-[10px] uppercase font-bold text-[#004a99]">
            <span>{band.category}</span>
            <span className="text-slate-300">•</span>
            <span>{band.origin}</span>
          </div>
          <h2 className="text-lg font-bold text-slate-900 truncate mt-0.5">{band.name}</h2>
          <p className="text-xs text-slate-500 mt-0.5">Adgangskode: <span className="font-mono text-[#004a99] font-bold bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100">{band.accessCode}</span></p>
        </div>
      </div>

      {/* Edit Form / Details Section */}
      {isEditing ? (
        <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4 animate-slide-down shadow-sm">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-widest flex items-center space-x-1.5">
              <Sparkles className="w-4 h-4 text-[#004a99]" />
              <span>Rediger detaljer</span>
            </h3>
            <div className="flex space-x-1">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">
                Reiseleder / Kontakt *
              </label>
              <input
                type="text"
                required
                value={editContact}
                onChange={(e) => setEditContact(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#004a99] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">
                Antall medlemmer
              </label>
              <input
                type="number"
                min={1}
                value={editMemberCount}
                onChange={(e) => setEditMemberCount(Number(e.target.value))}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#004a99] focus:bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">
                Telefon
              </label>
              <input
                type="text"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#004a99] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">
                E-post
              </label>
              <input
                type="email"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#004a99] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">
              Om oss
            </label>
            <textarea
              value={editAbout}
              onChange={(e) => setEditAbout(e.target.value)}
              rows={3}
              placeholder="Skriv litt om korpset, historie, repertoar osv..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#004a99] focus:bg-white resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-[#004a99] hover:bg-[#003d80] text-white font-bold py-2.5 px-4 rounded-xl flex items-center justify-center space-x-2 text-xs tracking-wider uppercase transition-all duration-300 shadow-md shadow-[#004a99]/10"
          >
            <Check className="w-4 h-4" />
            <span>{saving ? 'Lagrer...' : 'Lagre endringer'}</span>
          </button>
        </form>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4 relative shadow-sm text-slate-800">
          <button
            onClick={() => setIsEditing(true)}
            id="edit-profile-btn"
            className="absolute top-4 right-4 bg-slate-50 hover:bg-slate-100 border border-slate-200 p-2 rounded-xl text-[#004a99] flex items-center space-x-1.5 transition-colors text-xs font-bold"
          >
            <Edit2 className="w-3.5 h-3.5" />
            <span>Rediger info</span>
          </button>

          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-widest flex items-center space-x-1.5 border-b border-slate-100 pb-3 pr-28">
            <BookOpen className="w-4 h-4 text-[#004a99]" />
            <span>Korpsets Detaljer</span>
          </h3>

          <div className="space-y-3 pt-1">
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <div className="text-slate-500 font-semibold text-[10px] uppercase tracking-wider">Reiseleder / Kontakt</div>
                <div className="text-slate-900 font-bold mt-0.5">{band.contactPerson}</div>
              </div>
              <div>
                <div className="text-slate-500 font-semibold text-[10px] uppercase tracking-wider">Medlemmer</div>
                <div className="text-slate-900 font-bold mt-0.5">{band.memberCount} musikere</div>
              </div>
              <div>
                <div className="text-slate-500 font-semibold text-[10px] uppercase tracking-wider">Telefon</div>
                <div className="text-slate-700 mt-0.5 flex items-center space-x-1 font-mono font-medium">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>{band.phone || 'Ikke registrert'}</span>
                </div>
              </div>
              <div>
                <div className="text-slate-500 font-semibold text-[10px] uppercase tracking-wider">E-post</div>
                <div className="text-slate-700 mt-0.5 flex items-center space-x-1 truncate font-medium">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span>{band.email || 'Ikke registrert'}</span>
                </div>
              </div>
            </div>

            {band.about && (
              <div className="border-t border-slate-100 pt-3 space-y-1">
                <div className="text-slate-500 font-semibold text-[10px] uppercase tracking-wider">Beskrivelse</div>
                <p className="text-slate-600 text-xs leading-relaxed whitespace-pre-line">{band.about}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Customized Performance Schedule */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold text-slate-900 uppercase tracking-widest flex items-center space-x-1.5">
          <Calendar className="w-4 h-4 text-[#004a99]" />
          <span>Vårt Spilleprogram ({mySchedule.length})</span>
        </h3>

        {mySchedule.length === 0 ? (
          <div className="bg-white border border-slate-200 p-6 rounded-2xl text-center text-slate-500 text-xs italic shadow-sm">
            Ingen spesifikke opptredener lagt inn for {band.name} ennå. Ta kontakt med arrangør via chat-fanen om dette er feil.
          </div>
        ) : (
          <div className="space-y-2">
            {mySchedule.map((ev) => (
              <div key={ev.id} className="bg-white border border-slate-200 p-3.5 rounded-xl flex justify-between items-center hover:border-slate-300 transition-all duration-200 shadow-sm">
                <div className="space-y-1 min-w-0 pr-4">
                  <h4 className="text-sm font-bold text-slate-900 truncate">{ev.title}</h4>
                  <div className="text-slate-600 text-xs truncate flex items-center space-x-1">
                    <Globe className="w-3 h-3 text-[#004a99]" />
                    <span>{ev.location}</span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-xs font-bold text-[#004a99] font-mono">{ev.day}</div>
                  <div className="text-[10px] text-slate-500 font-mono mt-0.5">{ev.time}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Logout Button */}
      <button
        onClick={onLogout}
        id="logout-btn"
        className="w-full bg-rose-50 hover:bg-rose-100 text-red-600 border border-red-200 py-3.5 px-4 rounded-xl flex items-center justify-center space-x-2 text-xs font-bold uppercase tracking-wider transition-all duration-300 shadow-sm"
      >
        <LogOut className="w-4 h-4" />
        <span>Logg ut fra din sesjon</span>
      </button>
    </div>
  );
}
