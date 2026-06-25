import React, { useState, useEffect } from 'react';
import { collection, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Event, Band } from '../types';
import { Calendar, Clock, MapPin, Plus, Trash2, Edit2, X, Check, Eye, Waves, Compass, ChevronDown, ChevronUp, Info, Sparkles } from 'lucide-react';

interface ProgramViewProps {
  events: Event[];
  bands: Band[];
  userRole: 'guest' | 'band' | 'admin';
  userBandId?: string;
  refreshData: () => Promise<void>;
}

export default function ProgramView({
  events,
  bands,
  userRole,
  userBandId,
  refreshData,
}: ProgramViewProps) {
  // Department state
  const [selectedDept, setSelectedDept] = useState<'I' | 'II'>('II'); // Default to II since June 25 2026 is Avdeling II!
  
  const daysDeptI = ['Lørdag (20. juni)', 'Søndag (21. juni)', 'Mandag (22. juni)', 'Tirsdag (23. juni)', 'Onsdag (24. juni)'];
  const daysDeptII = ['Torsdag (25. juni)', 'Fredag (26. juni)', 'Lørdag (27. juni)', 'Søndag (28. juni)', 'Mandag (29. juni)'];
  
  const activeDays = selectedDept === 'I' ? daysDeptI : daysDeptII;
  const [selectedDay, setSelectedDay] = useState<string>('Torsdag (25. juni)');
  const [isWelcomeExpanded, setIsWelcomeExpanded] = useState<boolean>(true);
  const [expandedEventId, setExpandedEventId] = useState<string | null>(null);

  // Sync selected day on department changes
  const handleDeptChange = (dept: 'I' | 'II') => {
    setSelectedDept(dept);
    setSelectedDay(dept === 'I' ? 'Lørdag (20. juni)' : 'Torsdag (25. juni)');
  };

  // Admin and Form management states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formTime, setFormTime] = useState('');
  const [formDay, setFormDay] = useState<string>('Torsdag (25. juni)');
  const [formLocation, setFormLocation] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formType, setFormType] = useState<Event['type']>('concert');
  const [formDept, setFormDept] = useState<'I' | 'II' | 'begge'>('II');
  const [selectedBands, setSelectedBands] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  // Filter events based on selected department and selected day
  const filteredEvents = events
    .filter((e) => {
      const matchDept = !e.department || e.department === 'begge' || e.department === selectedDept;
      // If event day is standard like "Torsdag" or "Fredag", map it to "Torsdag (25. juni)" etc., or match directly if prefix matches
      const eDayLower = e.day.toLowerCase();
      const sDayLower = selectedDay.toLowerCase();
      const matchDay = eDayLower === sDayLower || sDayLower.startsWith(eDayLower);
      return matchDept && matchDay;
    })
    .sort((a, b) => a.time.localeCompare(b.time));

  const handleOpenAddForm = () => {
    setEditingEvent(null);
    setFormTitle('');
    setFormTime('');
    setFormDay(selectedDay);
    setFormLocation('');
    setFormDescription('');
    setFormType('concert');
    setFormDept(selectedDept);
    setSelectedBands([]);
    setIsFormOpen(true);
  };

  const handleOpenEditForm = (ev: Event, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingEvent(ev);
    setFormTitle(ev.title);
    setFormTime(ev.time);
    setFormDay(ev.day);
    setFormLocation(ev.location);
    setFormDescription(ev.description || '');
    setFormType(ev.type);
    setFormDept(ev.department || 'II');
    setSelectedBands(ev.bands || []);
    setIsFormOpen(true);
  };

  const handleBandCheckboxChange = (bandId: string) => {
    if (selectedBands.includes(bandId)) {
      setSelectedBands(selectedBands.filter((id) => id !== bandId));
    } else {
      setSelectedBands([...selectedBands, bandId]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle || !formTime || !formLocation) return;

    setLoading(true);
    try {
      const eventData = {
        title: formTitle,
        time: formTime,
        day: formDay,
        location: formLocation,
        description: formDescription,
        type: formType,
        bands: selectedBands,
        department: formDept,
      };

      if (editingEvent) {
        const docRef = doc(db, 'events', editingEvent.id);
        await updateDoc(docRef, eventData);
      } else {
        const colRef = collection(db, 'events');
        await addDoc(colRef, eventData);
      }

      await refreshData();
      setIsFormOpen(false);
    } catch (err) {
      console.error('Error saving event:', err);
      alert('Klarte ikke lagre programpost. Prøv igjen.');
      handleFirestoreError(err, editingEvent ? OperationType.UPDATE : OperationType.CREATE, editingEvent ? `events/${editingEvent.id}` : 'events');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEvent = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Er du sikker på at du vil slette denne programposten?')) return;

    try {
      await deleteDoc(doc(db, 'events', id));
      await refreshData();
    } catch (err) {
      console.error('Error deleting event:', err);
      alert('Klarte ikke slette programpost.');
      handleFirestoreError(err, OperationType.DELETE, `events/${id}`);
    }
  };

  const getTypeBadgeStyles = (type: Event['type']) => {
    switch (type) {
      case 'concert':
        return 'bg-emerald-50 border-emerald-200 text-emerald-700';
      case 'parade':
        return 'bg-amber-50 border-amber-200 text-amber-700';
      case 'ceremony':
        return 'bg-blue-50 border-blue-200 text-[#004a99]';
      case 'social':
        return 'bg-purple-50 border-purple-200 text-purple-700';
      default:
        return 'bg-slate-50 border-slate-200 text-slate-600';
    }
  };

  const getTypeLabel = (type: Event['type']) => {
    switch (type) {
      case 'concert':
        return 'Konsert';
      case 'parade':
        return 'Parade';
      case 'ceremony':
        return 'Seremoni';
      case 'social':
        return 'Sosialt';
      default:
        return 'Annet';
    }
  };

  return (
    <div className="flex flex-col space-y-4 pb-20">
      
      {/* Welcome / Info Card (Collapsible) */}
      <div className="bg-gradient-to-br from-blue-900 to-[#004a99] text-white rounded-2xl p-4 shadow-md relative overflow-hidden">
        {/* Decorative wave element */}
        <div className="absolute right-0 bottom-0 opacity-10 translate-y-1/4 translate-x-1/4 pointer-events-none">
          <Waves className="w-56 h-56" />
        </div>
        
        <div className="relative z-10 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="p-1 bg-white/10 rounded-lg text-amber-300">
                <Compass className="w-4 h-4 animate-pulse" />
              </span>
              <h2 className="text-xs font-bold uppercase tracking-wider text-amber-300 font-display">Nordsø-Festivalen 2026</h2>
            </div>
            <button 
              onClick={() => setIsWelcomeExpanded(!isWelcomeExpanded)}
              className="p-1 hover:bg-white/10 rounded-lg transition-colors"
            >
              {isWelcomeExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>

          <h3 className="text-base font-black tracking-tight leading-snug font-display">
            Velkommen på Nordsø-Festivalen 2026 i Blokhus!
          </h3>

          <p className="text-[11px] text-blue-100/90 leading-relaxed font-medium">
            Avdeling I: 20. juni - 24. juni 2026 <br />
            Avdeling II: 25. juni - 29. juni 2026
          </p>

          {isWelcomeExpanded && (
            <div className="pt-2 border-t border-white/10 text-[11px] space-y-2.5 text-blue-50/90 leading-relaxed animate-slide-down">
              <p>
                På Nordsø-Festivalen samles korps fra hele Norge til dager fylt med musikk, opplevelser og ekte sommerstemning i Blokhus.
              </p>
              <p>
                Musikken er det naturlige samlingspunktet – men dere velger selv om dere vil delta i konkurranser eller bare nyte konserter, oppmarsjer og fellesskapet. Det viktigste er opplevelsen av å spille sammen og skape minner ved Vesterhavet.
              </p>
              <p>
                Alle deltakere bor på <strong>Blokhus Feriecenter</strong> – rett ved en av Nordeuropas vakreste strender. Her kombineres festival og ferie med strandliv, subtropisk badeland, utendørs svømmebasseng og gode fellesområder som skaper den perfekte rammen rundt opplevelsen.
              </p>
              <div className="pt-1.5 flex items-start space-x-1 text-[10px] bg-white/5 p-2 rounded-xl border border-white/5">
                <Info className="w-3.5 h-3.5 shrink-0 text-amber-300 mt-0.5" />
                <p className="text-blue-100/80">
                  Arrangeres av Euro Tourist Rejsebureau ApS i samarbeid med Aalborg Kommune og de kommunale musikkskolene i Nordjylland. Nødvendig transport under festivalen er inkludert!
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Festival Division (Avdeling) Switcher */}
      <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1.5 rounded-xl border border-slate-200">
        <button
          onClick={() => handleDeptChange('I')}
          className={`py-2 text-xs font-bold rounded-lg transition-all ${
            selectedDept === 'I'
              ? 'bg-white text-[#004a99] shadow-sm border border-slate-200/50'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Avdeling I (20. - 24. juni)
        </button>
        <button
          onClick={() => handleDeptChange('II')}
          className={`py-2 text-xs font-bold rounded-lg transition-all ${
            selectedDept === 'II'
              ? 'bg-white text-[#004a99] shadow-sm border border-slate-200/50'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Avdeling II (25. - 29. juni)
        </button>
      </div>

      {/* Day Selector Tabs (Based on selected department) */}
      <div className="flex space-x-1.5 overflow-x-auto pb-1 scrollbar-none snap-x">
        {activeDays.map((day) => {
          const isSelected = selectedDay === day;
          return (
            <button
              key={day}
              id={`day-tab-${day.replace(/\s+/g, '-')}`}
              onClick={() => setSelectedDay(day)}
              className={`snap-center shrink-0 py-2 px-3 text-[11px] font-bold rounded-xl transition-all duration-200 ${
                isSelected
                  ? 'bg-[#004a99] text-white shadow-md shadow-[#004a99]/10'
                  : 'bg-white text-slate-500 hover:text-slate-800 border border-slate-200'
              }`}
            >
              {day}
            </button>
          );
        })}
      </div>

      {/* Admin Action Bar */}
      {userRole === 'admin' && (
        <button
          onClick={handleOpenAddForm}
          id="add-event-btn"
          className="w-full bg-[#004a99] hover:bg-[#003d80] text-white py-2.5 px-4 rounded-xl flex items-center justify-center space-x-2 text-xs font-bold uppercase tracking-wider transition-all duration-300 shadow-md shadow-[#004a99]/10"
        >
          <Plus className="w-4 h-4" />
          <span>Legg til ny programpost</span>
        </button>
      )}

      {/* Program list */}
      <div className="space-y-3">
        {filteredEvents.length === 0 ? (
          <div className="text-center py-12 bg-white border border-slate-200 rounded-2xl p-6 text-slate-500 text-xs">
            <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            Ingen programposter registrert for {selectedDay} i Avdeling {selectedDept}.
          </div>
        ) : (
          filteredEvents.map((ev) => {
            const isExpanded = expandedEventId === ev.id;
            const isUserPerforming = userRole === 'band' && userBandId && ev.bands?.includes(userBandId);

            return (
              <div
                key={ev.id}
                id={`event-card-${ev.id}`}
                onClick={() => setExpandedEventId(isExpanded ? null : ev.id)}
                className={`group border rounded-xl overflow-hidden cursor-pointer transition-all duration-300 bg-white ${
                  isExpanded ? 'border-[#004a99] ring-1 ring-[#004a99]/10' : 'border-slate-200 hover:border-slate-300 shadow-sm'
                }`}
              >
                {/* Event summary row */}
                <div className="p-4 flex flex-col space-y-2 relative">
                  {/* Performance highlight indicator for bands */}
                  {isUserPerforming && (
                    <div className="absolute top-3 right-3 bg-blue-100 text-[#004a99] border border-blue-200 text-[9px] font-extrabold tracking-wider px-2 py-0.5 rounded-full uppercase">
                      Du opptrer her!
                    </div>
                  )}

                  <div className="flex items-center space-x-2 text-slate-500 text-xs">
                    <Clock className="w-3.5 h-3.5 text-[#004a99]" />
                    <span className="font-semibold tracking-wide text-[#004a99] font-mono">{ev.time}</span>
                    <span className="text-slate-300">•</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${getTypeBadgeStyles(ev.type)}`}>
                      {getTypeLabel(ev.type)}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#004a99] transition-colors pr-10">
                    {ev.title}
                  </h3>

                  <div className="flex items-center space-x-1.5 text-slate-500 text-xs">
                    <MapPin className="w-3.5 h-3.5 text-rose-500/80" />
                    <span className="text-slate-600 truncate">{ev.location}</span>
                  </div>
                </div>

                {/* Event details drawer */}
                {isExpanded && (
                  <div className="px-4 pb-4 pt-1 border-t border-slate-100 bg-slate-50 text-xs text-slate-700 space-y-4 animate-slide-down">
                    {ev.description && (
                      <p className="leading-relaxed whitespace-pre-line text-slate-600">
                        {ev.description}
                      </p>
                    )}

                    {/* Performing Bands list */}
                    {ev.bands && ev.bands.length > 0 && (
                      <div className="space-y-2">
                        <div className="text-slate-500 font-semibold text-[10px] uppercase tracking-wider">
                          Deltakere på scenen
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {ev.bands.map((bandId) => {
                            const band = bands.find((b) => b.id === bandId);
                            if (!band) return null;
                            return (
                              <div
                                key={bandId}
                                className="inline-flex items-center space-x-1.5 bg-white border border-slate-200 rounded-lg py-1 px-2 text-[11px]"
                              >
                                {band.logoUrl && (
                                  <img
                                    src={band.logoUrl}
                                    alt={band.name}
                                    referrerPolicy="no-referrer"
                                    className="w-4 h-4 rounded-full object-cover shrink-0"
                                  />
                                )}
                                <span className="font-medium text-slate-800">{band.name}</span>
                                <span className="text-slate-500 text-[10px]">({band.origin})</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Admin Action bar on event */}
                    {userRole === 'admin' && (
                      <div className="flex justify-end space-x-2 pt-2 border-t border-slate-200">
                        <button
                          onClick={(e) => handleOpenEditForm(ev, e)}
                          id={`edit-event-btn-${ev.id}`}
                          className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 py-1.5 px-3 rounded-lg flex items-center space-x-1 text-[11px] font-medium"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-[#004a99]" />
                          <span>Rediger</span>
                        </button>
                        <button
                          onClick={(e) => handleDeleteEvent(ev.id, e)}
                          id={`delete-event-btn-${ev.id}`}
                          className="bg-rose-50 hover:bg-rose-100 text-red-600 border border-red-200 py-1.5 px-3 rounded-lg flex items-center space-x-1 text-[11px] font-medium"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Slett</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Form Dialog Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md overflow-hidden flex flex-col shadow-2xl">
            {/* Modal Header */}
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50 text-slate-900">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                {editingEvent ? 'Rediger programpost' : 'Legg til ny programpost'}
              </h3>
              <button
                onClick={() => setIsFormOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handleSubmit} className="p-4 space-y-4 overflow-y-auto max-h-[70vh] text-slate-800">
              <div>
                <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1.5">
                  Tittel *
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="F.eks. Konsert: Oslo Jentekorps"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#004a99] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1.5">
                    Festivalavdeling *
                  </label>
                  <select
                    value={formDept}
                    onChange={(e) => {
                      const dept = e.target.value as 'I' | 'II' | 'begge';
                      setFormDept(dept);
                      // Update formDay to matches selected dept's first day
                      if (dept === 'I') setFormDay(daysDeptI[0]);
                      else if (dept === 'II') setFormDay(daysDeptII[0]);
                    }}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#004a99] focus:bg-white"
                  >
                    <option value="I">Avdeling I (20. - 24. juni)</option>
                    <option value="II">Avdeling II (25. - 29. juni)</option>
                    <option value="begge">Begge avdelinger</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1.5">
                    Dag *
                  </label>
                  <select
                    value={formDay}
                    onChange={(e) => setFormDay(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#004a99] focus:bg-white"
                  >
                    {(formDept === 'I' ? daysDeptI : formDept === 'II' ? daysDeptII : [...daysDeptI, ...daysDeptII]).map((day) => (
                      <option key={day} value={day}>
                        {day}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1.5">
                    Tid *
                  </label>
                  <input
                    type="text"
                    required
                    value={formTime}
                    onChange={(e) => setFormTime(e.target.value)}
                    placeholder="F.eks. 14:00 - 15:30"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#004a99] focus:bg-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1.5">
                    Type *
                  </label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as Event['type'])}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#004a99] focus:bg-white"
                  >
                    <option value="concert">Konsert</option>
                    <option value="parade">Parade</option>
                    <option value="ceremony">Seremoni</option>
                    <option value="social">Sosialt</option>
                    <option value="other">Annet</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1.5">
                  Sted *
                </label>
                <input
                  type="text"
                  required
                  value={formLocation}
                  onChange={(e) => setFormLocation(e.target.value)}
                  placeholder="F.eks. Strandscenen Blokhus"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#004a99] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1.5">
                  Beskrivelse
                </label>
                <textarea
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Beskriv arrangementet..."
                  rows={3}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#004a99] focus:bg-white resize-none"
                />
              </div>

              {/* Band participation Checklist */}
              <div className="space-y-2">
                <label className="block text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                  Medvirkende Korps
                </label>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 max-h-40 overflow-y-auto space-y-2">
                  {bands
                    .filter(b => formDept === 'begge' || !b.department || b.department === 'begge' || b.department === formDept)
                    .map((band) => {
                      const isChecked = selectedBands.includes(band.id);
                      return (
                        <label
                          key={band.id}
                          className="flex items-center space-x-3 cursor-pointer text-xs text-slate-700 hover:text-slate-900"
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleBandCheckboxChange(band.id)}
                            className="rounded text-[#004a99] focus:ring-[#004a99]/20 bg-white border-slate-300 w-4 h-4"
                          />
                          <div className="flex flex-col">
                            <span className="font-semibold text-slate-800">{band.name}</span>
                            <span className="text-[9px] text-slate-500">{band.origin}</span>
                          </div>
                        </label>
                      );
                    })}
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#004a99] hover:bg-[#003d80] text-white font-bold py-2.5 px-4 rounded-xl flex items-center justify-center space-x-2 text-xs tracking-wider uppercase transition-all duration-300"
                >
                  <Check className="w-4 h-4" />
                  <span>{loading ? 'Lagrer...' : 'Lagre programpost'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
