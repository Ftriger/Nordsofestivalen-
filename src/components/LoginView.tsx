import React, { useState } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { UserSession } from '../types';
import { LogIn, Key, HelpCircle, ArrowRight, Music, AlertCircle } from 'lucide-react';

interface LoginViewProps {
  onLoginSuccess: (session: UserSession) => void;
  isLoading: boolean;
}

export default function LoginView({ onLoginSuccess, isLoading: parentLoading }: LoginViewProps) {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showDemoCodes, setShowDemoCodes] = useState(true);

  const handleLogin = async (e?: React.FormEvent, overrideCode?: string) => {
    if (e) e.preventDefault();
    const loginCode = (overrideCode || code).trim().toUpperCase();

    if (!loginCode) {
      setError('Vennligst skriv inn en kode.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // 1. Check if it's admin code
      if (loginCode === 'ADMIN2026') {
        const session: UserSession = {
          role: 'admin',
        };
        onLoginSuccess(session);
        setLoading(false);
        return;
      }

      // 2. Query band by accessCode in Firestore
      const bandsRef = collection(db, 'bands');
      const q = query(bandsRef, where('accessCode', '==', loginCode));
      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        const bandDoc = querySnapshot.docs[0];
        const bandData = bandDoc.data();
        const session: UserSession = {
          role: 'band',
          bandId: bandDoc.id,
          bandName: bandData.name,
        };
        onLoginSuccess(session);
      } else {
        setError('Ugyldig adgangskode. Sjekk koden og prøv igjen.');
      }
    } catch (err) {
      console.error('Login error:', err);
      setError('Det oppsto en feil under påloggingen. Prøv igjen.');
      handleFirestoreError(err, OperationType.GET, 'bands');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoClick = (demoCode: string) => {
    setCode(demoCode);
    handleLogin(undefined, demoCode);
  };

  return (
    <div className="flex flex-col space-y-6 pb-20 text-slate-800">
      <div className="text-center space-y-2">
        <div className="inline-flex p-3 bg-blue-50 rounded-full border border-blue-200 text-[#004a99] mb-2">
          <Key className="w-8 h-8 animate-pulse" />
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 font-sans">Pålogging for korps</h2>
        <p className="text-sm text-slate-500">
          Skriv inn tildelt adgangskode for ditt korps eller som administrator.
        </p>
      </div>

      <form onSubmit={handleLogin} className="space-y-4">
        <div className="relative">
          <input
            type="text"
            id="login-code-input"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="F.eks. OSLO2026"
            className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3.5 pl-11 text-slate-900 placeholder-slate-400 font-mono tracking-widest focus:outline-none focus:border-[#004a99] focus:bg-white text-center text-lg uppercase transition-all duration-300 shadow-sm"
            disabled={loading}
          />
          <Key className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        </div>

        {error && (
          <div className="flex items-start space-x-2 bg-red-50 border border-red-200 text-red-600 p-3.5 rounded-xl text-xs">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          id="submit-login-btn"
          disabled={loading}
          className="w-full bg-[#004a99] hover:bg-[#003d80] active:bg-[#003366] text-white font-bold py-3.5 px-4 rounded-xl flex items-center justify-center space-x-2 transition-all duration-300 disabled:opacity-50 shadow-md shadow-[#004a99]/10"
        >
          <span>{loading ? 'Logger inn...' : 'Søk adgang'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      {/* Demo codes info section */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-sm">
        <button
          type="button"
          onClick={() => setShowDemoCodes(!showDemoCodes)}
          className="w-full flex items-center justify-between text-slate-700 text-xs font-semibold focus:outline-none hover:text-slate-900"
        >
          <div className="flex items-center space-x-1.5">
            <HelpCircle className="w-4 h-4 text-[#004a99]" />
            <span>Trenger du test-koder? (Demo-moduser)</span>
          </div>
          <span className="text-[10px] text-[#004a99] font-semibold">
            {showDemoCodes ? 'Skjul' : 'Vis'}
          </span>
        </button>

        {showDemoCodes && (
          <div className="space-y-3 text-xs text-slate-500 border-t border-slate-100 pt-3 animate-fade-in">
            <p>Klikk på en av de forhåndsdefinerte kodene under for å logge inn umiddelbart:</p>
            
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                id="demo-btn-oslo"
                onClick={() => handleDemoClick('OSLO2026')}
                className="bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-[#004a99]/40 p-2.5 rounded-lg text-left transition-all duration-200"
              >
                <div className="font-mono text-slate-800 text-[11px] font-bold">OSLO2026</div>
                <div className="text-[10px] text-slate-500 truncate mt-0.5">Oslo Jentekorps</div>
              </button>

              <button
                type="button"
                id="demo-btn-gote"
                onClick={() => handleDemoClick('GOTE2026')}
                className="bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-[#004a99]/40 p-2.5 rounded-lg text-left transition-all duration-200"
              >
                <div className="font-mono text-slate-800 text-[11px] font-bold">GOTE2026</div>
                <div className="text-[10px] text-slate-500 truncate mt-0.5">Göteborg Brass Band</div>
              </button>

              <button
                type="button"
                id="demo-btn-ring"
                onClick={() => handleDemoClick('RING2026')}
                className="bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-[#004a99]/40 p-2.5 rounded-lg text-left transition-all duration-200"
              >
                <div className="font-mono text-slate-800 text-[11px] font-bold">RING2026</div>
                <div className="text-[10px] text-slate-500 truncate mt-0.5">Ringkøbing Concert</div>
              </button>

              <button
                type="button"
                id="demo-btn-admin"
                onClick={() => handleDemoClick('ADMIN2026')}
                className="bg-blue-50/50 hover:bg-blue-50 border border-blue-200 hover:border-[#004a99]/40 p-2.5 rounded-lg text-left transition-all duration-200"
              >
                <div className="font-mono text-[#004a99] text-[11px] font-bold">ADMIN2026</div>
                <div className="text-[10px] text-blue-900/80 truncate mt-0.5">Arrangør / Admin</div>
              </button>
            </div>
            
            <p className="text-[10px] text-slate-400 italic mt-1 leading-relaxed">
              * Korps-innlogging lar deg redigere profil, se eget program og chatte live med arrangør. Admin-innlogging lar deg styre program, korps og sende push-varsler.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
