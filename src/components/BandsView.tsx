import React, { useState } from 'react';
import { collection, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Band, Event } from '../types';
import { Users, Search, Plus, Trash2, Edit2, X, Check, Globe, Key, Phone, Mail, Award, Info, Calendar } from 'lucide-react';

interface BandsViewProps {
  bands: Band[];
  events: Event[];
  userRole: 'guest' | 'band' | 'admin';
  refreshData: () => Promise<void>;
}

export default function BandsView({ bands, events, userRole, refreshData }: BandsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [expandedBandId, setExpandedBandId] = useState<string | null>(null);

  // Form management states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingBand, setEditingBand] = useState<Band | null>(null);
  const [formName, setFormName] = useState('');
  const [formOrigin, setFormOrigin] = useState('');
  const [formMemberCount, setFormMemberCount] = useState(30);
  const [formContactPerson, setFormContactPerson] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formCategory, setFormCategory] = useState('Skolekorps');
  const [formAbout, setFormAbout] = useState('');
  const [formAccessCode, setFormAccessCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [formDept, setFormDept] = useState<'I' | 'II' | 'begge'>('I');
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<'all' | 'I' | 'II'>('all');

  // Extract unique categories for filter dropdown
  const categories = ['all', ...Array.from(new Set(bands.map((b) => b.category)))];

  const filteredBands = bands.filter((b) => {
    const matchesSearch =
      b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.origin.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.contactPerson.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCategory = selectedCategory === 'all' || b.category === selectedCategory;

    const matchesDept = selectedDeptFilter === 'all' || !b.department || b.department === 'begge' || b.department === selectedDeptFilter;

    return matchesSearch && matchesCategory && matchesDept;
  });

  const handleOpenAddForm = () => {
    setEditingBand(null);
    setFormName('');
    setFormOrigin('');
    setFormMemberCount(30);
    setFormContactPerson('');
    setFormPhone('');
    setFormEmail('');
    setFormCategory('Skolekorps');
    setFormAbout('');
    setFormDept('I');
    // Generate random distinct access code
    const generatedCode = `NORD-${Math.floor(1000 + Math.random() * 9000)}`;
    setFormAccessCode(generatedCode);
    setIsFormOpen(true);
  };

  const handleOpenEditForm = (band: Band, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingBand(band);
    setFormName(band.name);
    setFormOrigin(band.origin);
    setFormMemberCount(band.memberCount);
    setFormContactPerson(band.contactPerson);
    setFormPhone(band.phone);
    setFormEmail(band.email);
    setFormCategory(band.category);
    setFormAbout(band.about || '');
    setFormAccessCode(band.accessCode);
    setFormDept(band.department || 'I');
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formOrigin || !formContactPerson || !formAccessCode) return;

    setLoading(true);
    try {
      const bandData = {
        name: formName,
        origin: formOrigin,
        memberCount: Number(formMemberCount),
        contactPerson: formContactPerson,
        phone: formPhone,
        email: formEmail,
        category: formCategory,
        about: formAbout,
        accessCode: formAccessCode.toUpperCase().trim(),
        logoUrl: editingBand?.logoUrl || 'https://images.unsplash.com/photo-1511192336575-5a79af67a629?w=120&auto=format&fit=crop&q=60&ixlib=rb-4.0.3',
        department: formDept,
      };

      if (editingBand) {
        // Update Band
        const docRef = doc(db, 'bands', editingBand.id);
        await updateDoc(docRef, bandData);
      } else {
        // Create Band with a nice deterministic ID or generated ID
        const colRef = collection(db, 'bands');
        await addDoc(colRef, bandData);
      }

      await refreshData();
      setIsFormOpen(false);
    } catch (err) {
      console.error('Error saving band:', err);
      alert('Klarte ikke lagre korps. Prøv igjen.');
      handleFirestoreError(err, editingBand ? OperationType.UPDATE : OperationType.CREATE, editingBand ? `bands/${editingBand.id}` : 'bands');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteBand = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Er du sikker på at du vil fjerne dette korpset?')) return;

    try {
      await deleteDoc(doc(db, 'bands', id));
      await refreshData();
    } catch (err) {
      console.error('Error deleting band:', err);
      alert('Klarte ikke slette korps.');
      handleFirestoreError(err, OperationType.DELETE, `bands/${id}`);
    }
  };

  // Find events for a specific band
  const getBandSchedule = (bandId: string) => {
    return events
      .filter((ev) => ev.bands && ev.bands.includes(bandId))
      .sort((a, b) => {
        // Sort by day order, then time
        const dayOrder: Record<string, number> = { Torsdag: 1, Fredag: 2, Lørdag: 3, Søndag: 4 };
        const dayDiff = dayOrder[a.day] - dayOrder[b.day];
        if (dayDiff !== 0) return dayDiff;
        return a.time.localeCompare(b.time);
      });
  };

  return (
    <div className="flex flex-col space-y-4 pb-20">
      {/* Search & Filter Controls */}
      <div className="space-y-2">
        <div className="flex space-x-2">
          <div className="relative flex-1">
            <input
              type="text"
              id="band-search-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Søk etter korps, sted..."
              className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3.5 pl-9 text-xs text-slate-900 focus:outline-none focus:border-[#004a99] placeholder-slate-400 transition-all duration-300 shadow-sm"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-xs text-slate-700 focus:outline-none focus:border-[#004a99] shadow-sm"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'all' ? 'Alle typer' : cat}
              </option>
            ))}
          </select>
        </div>

        {/* Department filter row */}
        <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/60">
          <button
            onClick={() => setSelectedDeptFilter('all')}
            className={`py-1.5 text-[10px] font-bold rounded-lg transition-all ${
              selectedDeptFilter === 'all'
                ? 'bg-white text-[#004a99] shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Alle avd.
          </button>
          <button
            onClick={() => setSelectedDeptFilter('I')}
            className={`py-1.5 text-[10px] font-bold rounded-lg transition-all ${
              selectedDeptFilter === 'I'
                ? 'bg-white text-[#004a99] shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Avdeling I
          </button>
          <button
            onClick={() => setSelectedDeptFilter('II')}
            className={`py-1.5 text-[10px] font-bold rounded-lg transition-all ${
              selectedDeptFilter === 'II'
                ? 'bg-white text-[#004a99] shadow-sm'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Avdeling II
          </button>
        </div>
      </div>

      {/* Admin Add Band Button */}
      {userRole === 'admin' && (
        <button
          onClick={handleOpenAddForm}
          id="add-band-btn"
          className="w-full bg-[#004a99] hover:bg-[#003d80] text-white py-2.5 px-4 rounded-xl flex items-center justify-center space-x-2 text-xs font-bold uppercase tracking-wider transition-all duration-300 shadow-md shadow-[#004a99]/10"
        >
          <Plus className="w-4 h-4" />
          <span>Registrer nytt korps</span>
        </button>
      )}

      {/* Bands list */}
      <div className="space-y-3">
        {filteredBands.length === 0 ? (
          <div className="text-center py-12 text-slate-500 text-sm">
            Ingen deltakende korps samsvarer med søket ditt.
          </div>
        ) : (
          filteredBands.map((band) => {
            const isExpanded = expandedBandId === band.id;
            const bandSchedule = getBandSchedule(band.id);

            return (
              <div
                key={band.id}
                id={`band-card-${band.id}`}
                onClick={() => setExpandedBandId(isExpanded ? null : band.id)}
                className={`group border rounded-xl overflow-hidden cursor-pointer transition-all duration-300 bg-white ${
                  isExpanded ? 'border-[#004a99] ring-1 ring-[#004a99]/10' : 'border-slate-200 hover:border-slate-300 shadow-sm'
                }`}
              >
                {/* Header info */}
                <div className="p-4 flex items-center space-x-3">
                  <div className="w-11 h-11 bg-slate-100 rounded-xl border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                    {band.logoUrl ? (
                      <img
                        src={band.logoUrl}
                        alt={band.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Users className="w-5 h-5 text-[#004a99]" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-1.5 mb-0.5 flex-wrap gap-y-1">
                      <span className="px-1.5 py-0.5 bg-slate-50 text-slate-600 text-[9px] font-bold rounded uppercase border border-slate-200">
                        {band.category}
                      </span>
                      <span className="text-slate-300 text-xs shrink-0">•</span>
                      <span className="text-slate-500 text-[10px] font-semibold shrink-0">{band.memberCount} medl.</span>
                      <span className="text-slate-300 text-xs shrink-0">•</span>
                      <span className={`px-1.5 py-0.5 text-[9px] font-bold rounded uppercase border shrink-0 ${
                        band.department === 'I'
                          ? 'bg-blue-50 border-blue-200 text-[#004a99]'
                          : band.department === 'II'
                          ? 'bg-amber-50 border-amber-200 text-amber-700'
                          : 'bg-indigo-50 border-indigo-200 text-indigo-700'
                      }`}>
                        Avd. {band.department || 'I'}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#004a99] transition-colors truncate">
                      {band.name}
                    </h3>

                    <div className="flex items-center space-x-1 text-slate-500 text-xs">
                      <Globe className="w-3 h-3 text-[#004a99]/80" />
                      <span className="truncate text-slate-600">{band.origin}</span>
                    </div>
                  </div>
                </div>

                {/* Expanded Details Drawer */}
                {isExpanded && (
                  <div className="px-4 pb-4 pt-2 border-t border-slate-100 bg-slate-50 text-xs text-slate-700 space-y-4 animate-slide-down">
                    {/* About Section */}
                    {band.about && (
                      <div className="space-y-1">
                        <div className="text-slate-500 font-semibold text-[10px] uppercase tracking-wider flex items-center space-x-1">
                          <Info className="w-3 h-3 text-[#004a99]" />
                          <span>Om korpset</span>
                        </div>
                        <p className="leading-relaxed text-slate-600 whitespace-pre-line">
                          {band.about}
                        </p>
                      </div>
                    )}

                    {/* Contacts Details Panel */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-white border border-slate-200 p-2.5 rounded-xl text-[11px] text-slate-800 shadow-sm">
                      <div className="space-y-1">
                        <div className="text-slate-500 font-medium">Reiseleder</div>
                        <div className="text-slate-900 font-semibold">{band.contactPerson}</div>
                      </div>

                      {/* Access code visibility for admin & the band itself */}
                      {(userRole === 'admin' || userRole === 'band') && (
                        <div className="space-y-1">
                          <div className="text-slate-500 font-medium flex items-center space-x-1">
                            <Key className="w-3 h-3 text-[#004a99]" />
                            <span>Adgangskode (for pålogging)</span>
                          </div>
                          <div className="text-[#004a99] font-mono font-bold tracking-wider">{band.accessCode}</div>
                        </div>
                      )}

                      <div className="space-y-1">
                        <div className="text-slate-500 font-medium">Telefon</div>
                        <div className="text-slate-700 flex items-center space-x-1">
                          <Phone className="w-3 h-3 text-slate-400" />
                          <span>{band.phone || 'Ikke registrert'}</span>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="text-slate-500 font-medium">E-post</div>
                        <div className="text-slate-700 flex items-center space-x-1 truncate">
                          <Mail className="w-3 h-3 text-slate-400" />
                          <span>{band.email || 'Ikke registrert'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Specific performance schedule */}
                    <div className="space-y-2">
                      <div className="text-slate-500 font-semibold text-[10px] uppercase tracking-wider flex items-center space-x-1">
                        <Calendar className="w-3.5 h-3.5 text-[#004a99]" />
                        <span>Spilleplan / Program for {band.name}</span>
                      </div>

                      {bandSchedule.length === 0 ? (
                        <div className="bg-white border border-slate-200 p-3 rounded-lg text-slate-500 italic text-center shadow-sm">
                          Ingen spesifikke opptredener lagt inn ennå.
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          {bandSchedule.map((sched) => (
                            <div
                              key={sched.id}
                              className="bg-white border border-slate-200 p-2.5 rounded-lg flex justify-between items-center shadow-sm"
                            >
                              <div className="space-y-0.5">
                                <div className="font-semibold text-slate-800 text-[11px]">{sched.title}</div>
                                <div className="text-[10px] text-slate-500 flex items-center space-x-1">
                                  <span>{sched.location}</span>
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <div className="text-[10px] font-bold text-[#004a99] font-mono">{sched.day}</div>
                                <div className="text-[9px] text-slate-500 font-mono mt-0.5">{sched.time}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Admin Delete & Edit Buttons */}
                    {userRole === 'admin' && (
                      <div className="flex justify-end space-x-2 pt-2 border-t border-slate-200">
                        <button
                          onClick={(e) => handleOpenEditForm(band, e)}
                          id={`edit-band-btn-${band.id}`}
                          className="bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 py-1.5 px-3 rounded-lg flex items-center space-x-1 text-[11px] font-medium"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-[#004a99]" />
                          <span>Rediger profil</span>
                        </button>
                        <button
                          onClick={(e) => handleDeleteBand(band.id, e)}
                          id={`delete-band-btn-${band.id}`}
                          className="bg-rose-50 hover:bg-rose-100 text-red-600 border border-red-200 py-1.5 px-3 rounded-lg flex items-center space-x-1 text-[11px] font-medium"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Fjern korps</span>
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
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                {editingBand ? 'Rediger korps-profil' : 'Registrer nytt korps'}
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
                <label className="block text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1.5">
                  Korpsets navn *
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="F.eks. Oslo Jentekorps"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#004a99] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1.5">
                    Hvor fra (Land/By) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formOrigin}
                    onChange={(e) => setFormOrigin(e.target.value)}
                    placeholder="F.eks. Norge (Oslo)"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#004a99] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1.5">
                    Antall medlemmer *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={formMemberCount}
                    onChange={(e) => setFormMemberCount(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#004a99] focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1.5">
                    Kategori *
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#004a99] focus:bg-white"
                  >
                    <option value="Skolekorps">Skolekorps</option>
                    <option value="Brass Band">Brass Band</option>
                    <option value="Janitsjar">Janitsjar</option>
                    <option value="Kor">Kor</option>
                    <option value="Orkester">Orkester</option>
                    <option value="Annet">Annet / Storband</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1.5">
                    Adgangskode (Unik) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formAccessCode}
                    onChange={(e) => setFormAccessCode(e.target.value)}
                    placeholder="F.eks. OSLO2026"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#004a99] focus:bg-white font-mono uppercase"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1.5">
                  Festivalavdeling *
                </label>
                <select
                  value={formDept}
                  onChange={(e) => setFormDept(e.target.value as 'I' | 'II' | 'begge')}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#004a99] focus:bg-white"
                >
                  <option value="I">Avdeling I (20. - 24. juni)</option>
                  <option value="II">Avdeling II (25. - 29. juni)</option>
                  <option value="begge">Begge avdelinger</option>
                </select>
              </div>

              <div className="border-t border-slate-100 pt-3 space-y-3">
                <h4 className="text-[10px] font-bold text-[#004a99] uppercase tracking-widest">Reiseleder / Kontaktinfo</h4>
                
                <div>
                  <label className="block text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1.5">
                    Kontaktperson *
                  </label>
                  <input
                    type="text"
                    required
                    value={formContactPerson}
                    onChange={(e) => setFormContactPerson(e.target.value)}
                    placeholder="Navn på reiseleder"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#004a99] focus:bg-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1.5">
                      Telefon
                    </label>
                    <input
                      type="text"
                      value={formPhone}
                      onChange={(e) => setFormPhone(e.target.value)}
                      placeholder="Mobilnummer"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#004a99] focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1.5">
                      E-post
                    </label>
                    <input
                      type="email"
                      value={formEmail}
                      onChange={(e) => setFormEmail(e.target.value)}
                      placeholder="Adresse"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#004a99] focus:bg-white"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1.5">
                  Om korpset (Historie, repertoar osv)
                </label>
                <textarea
                  value={formAbout}
                  onChange={(e) => setFormAbout(e.target.value)}
                  placeholder="Skriv litt om korpset..."
                  rows={3}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#004a99] focus:bg-white resize-none"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#004a99] hover:bg-[#003d80] text-white font-bold py-2.5 px-4 rounded-xl flex items-center justify-center space-x-2 text-xs tracking-wider uppercase transition-all duration-300"
                >
                  <Check className="w-4 h-4" />
                  <span>{loading ? 'Lagrer...' : 'Lagre korps'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
