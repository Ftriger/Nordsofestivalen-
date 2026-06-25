import React, { useState, useEffect, useRef } from 'react';
import { collection, addDoc, onSnapshot, query, orderBy, limit, serverTimestamp, getDocs, updateDoc, doc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Message, Band } from '../types';
import { MessageSquare, Send, User, Shield, Clock, Search, ChevronRight, Check } from 'lucide-react';

interface ChatViewProps {
  userRole: 'band' | 'admin';
  bandId?: string; // set if userRole === 'band'
  bandName?: string; // set if userRole === 'band'
  bands: Band[]; // list of bands for admin inbox
}

export default function ChatView({ userRole, bandId, bandName, bands }: ChatViewProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);

  // Admin states
  const [selectedAdminBand, setSelectedAdminBand] = useState<Band | null>(null);
  const [adminChatsPreview, setAdminChatsPreview] = useState<Record<string, Message | null>>({});
  const [searchQuery, setSearchQuery] = useState('');

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Auto scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, selectedAdminBand]);

  // Load chats preview for Admin Inbox
  useEffect(() => {
    if (userRole !== 'admin') return;

    // For each band, listen to the latest message to show in the list
    const unsubscribes = bands.map((band) => {
      const msgsRef = collection(db, 'bands', band.id, 'messages');
      const q = query(msgsRef, orderBy('timestamp', 'desc'), limit(1));
      
      return onSnapshot(q, (snapshot) => {
        if (!snapshot.empty) {
          const docData = snapshot.docs[0].data();
          setAdminChatsPreview((prev) => ({
            ...prev,
            [band.id]: {
              id: snapshot.docs[0].id,
              senderId: docData.senderId,
              senderName: docData.senderName,
              text: docData.text,
              timestamp: docData.timestamp || new Date().toISOString(),
            },
          }));
        } else {
          setAdminChatsPreview((prev) => ({
            ...prev,
            [band.id]: null,
          }));
        }
      }, (error) => {
        handleFirestoreError(error, OperationType.LIST, `bands/${band.id}/messages`);
      });
    });

    return () => {
      unsubscribes.forEach((unsub) => unsub());
    };
  }, [userRole, bands]);

  // Load chat stream for the active conversation
  useEffect(() => {
    const activeBandId = userRole === 'band' ? bandId : selectedAdminBand?.id;
    if (!activeBandId) return;

    const msgsRef = collection(db, 'bands', activeBandId, 'messages');
    const q = query(msgsRef, orderBy('timestamp', 'asc'), limit(50));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const loadedMsgs: Message[] = [];
      snapshot.forEach((d) => {
        const data = d.data();
        loadedMsgs.push({
          id: d.id,
          senderId: data.senderId,
          senderName: data.senderName,
          text: data.text,
          timestamp: data.timestamp || new Date().toISOString(),
        });
      });
      setMessages(loadedMsgs);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `bands/${activeBandId}/messages`);
    });

    return () => unsubscribe();
  }, [userRole, bandId, selectedAdminBand]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const textToSend = inputText.trim();
    if (!textToSend) return;

    const activeBandId = userRole === 'band' ? bandId : selectedAdminBand?.id;
    if (!activeBandId) return;

    setInputText('');
    try {
      const messageData = {
        senderId: userRole === 'band' ? bandId : 'admin',
        senderName: userRole === 'band' ? (bandName || 'Korps') : 'Arrangør',
        text: textToSend,
        timestamp: new Date().toISOString(), // Use iso string so it updates instantly
      };

      await addDoc(collection(db, 'bands', activeBandId, 'messages'), messageData);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `bands/${activeBandId}/messages`);
    }
  };

  const formatDate = (isoString: string) => {
    if (!isoString) return '';
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString('no-NO', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  // --- RENDERING FOR ADMIN VIEW INBOX ---
  if (userRole === 'admin' && !selectedAdminBand) {
    const filteredBands = bands.filter((b) =>
      b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.origin.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
      <div className="flex flex-col space-y-4 pb-20 h-full max-h-[80vh] text-slate-800">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-slate-900 font-sans">Meldingsinnboks</h2>
          <p className="text-xs text-slate-500">Kommuniser direkte med reiseledere for de påmeldte korpsene.</p>
        </div>

        {/* Inbox Search */}
        <div className="relative">
          <input
            type="text"
            id="inbox-search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Søk etter korps..."
            className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3.5 pl-9 text-xs text-slate-900 focus:outline-none focus:border-[#004a99] placeholder-slate-400 transition-all duration-300 shadow-sm"
          />
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        </div>

        {/* Band Conversations List */}
        <div className="space-y-2 overflow-y-auto max-h-[60vh] pr-1">
          {filteredBands.map((band) => {
            const latestMsg = adminChatsPreview[band.id];

            return (
              <div
                key={band.id}
                id={`admin-chat-row-${band.id}`}
                onClick={() => setSelectedAdminBand(band)}
                className="bg-white border border-slate-200 hover:border-slate-300 p-3.5 rounded-xl cursor-pointer flex items-center justify-between transition-all duration-200 shadow-sm"
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="w-10 h-10 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-center shrink-0">
                    <User className="w-5 h-5 text-[#004a99]" />
                  </div>
                  
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-slate-900 truncate pr-4">{band.name}</h4>
                    <p className="text-[10px] text-slate-500 truncate mt-0.5">
                      {latestMsg ? (
                        <span className={latestMsg.senderId === 'admin' ? 'text-slate-400' : 'text-slate-700 font-semibold'}>
                          {latestMsg.senderId === 'admin' ? 'Du: ' : ''}{latestMsg.text}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic">Ingen meldinger ennå</span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0 ml-2 flex flex-col items-end space-y-1">
                  {latestMsg && (
                    <span className="text-[9px] text-slate-400 font-mono">
                      {formatDate(latestMsg.timestamp)}
                    </span>
                  )}
                  {latestMsg && latestMsg.senderId !== 'admin' && (
                    <span className="h-2 w-2 rounded-full bg-[#004a99] animate-pulse"></span>
                  )}
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // --- RENDERING FOR ACTIVE CHAT CONVERSATION (Shared by Band and Admin with specific selection) ---
  const headerName = userRole === 'band' ? 'Festivalarrangør' : selectedAdminBand?.name;
  const headerSubtitle = userRole === 'band' ? 'Hjelp og support' : `Reiseleder: ${selectedAdminBand?.contactPerson || ''}`;

  return (
    <div className="flex flex-col h-[74vh] bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden relative shadow-md">
      {/* Chat Header */}
      <div className="bg-white p-3 px-4 border-b border-slate-200 flex items-center justify-between z-10 shadow-sm">
        <div className="flex items-center space-x-3">
          {userRole === 'admin' && (
            <button
              onClick={() => setSelectedAdminBand(null)}
              id="back-to-inbox-btn"
              className="text-xs text-[#004a99] hover:text-[#003d80] font-bold flex items-center py-1 pr-2"
            >
              ← Innboks
            </button>
          )}

          <div className="w-9 h-9 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-center shrink-0">
            {userRole === 'band' ? (
              <Shield className="w-4 h-4 text-[#004a99]" />
            ) : (
              <User className="w-4 h-4 text-[#004a99]" />
            )}
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-900 truncate max-w-[150px]">{headerName}</h3>
            <p className="text-[9px] text-slate-500">{headerSubtitle}</p>
          </div>
        </div>

        <span className="text-[8px] bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider">
          Tilkoblet
        </span>
      </div>

      {/* Messages Stream */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-2 text-slate-500">
            <MessageSquare className="w-8 h-8 text-[#004a99]/40 animate-pulse" />
            <p className="text-xs font-medium text-slate-600">Skriv en melding for å starte samtalen med {userRole === 'band' ? 'arrangør' : 'korps'}.</p>
            <p className="text-[10px] text-slate-400 max-w-[200px]">Meldinger her lagres i sanntid for rask og trygg koordinering under festivalen.</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = userRole === 'band' ? msg.senderId === bandId : msg.senderId === 'admin';

            return (
              <div
                key={msg.id}
                className={`flex flex-col max-w-[75%] ${isMe ? 'self-end ml-auto items-end' : 'self-start mr-auto items-start'}`}
              >
                <div className="text-[9px] text-slate-400 mb-0.5 px-1 font-semibold">
                  {msg.senderName}
                </div>

                <div
                  className={`p-3 rounded-2xl text-xs relative leading-relaxed shadow-sm ${
                    isMe
                      ? 'bg-[#004a99] text-white rounded-tr-none font-medium'
                      : 'bg-white text-slate-800 rounded-tl-none border border-slate-200'
                  }`}
                >
                  <p className="break-words whitespace-pre-wrap">{msg.text}</p>
                  
                  <div className={`text-[8px] font-mono mt-1 flex items-center justify-end space-x-1 ${isMe ? 'text-blue-100/80' : 'text-slate-400'}`}>
                    <Clock className="w-2.5 h-2.5" />
                    <span>{formatDate(msg.timestamp)}</span>
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Chat Input Footer */}
      <form onSubmit={handleSendMessage} className="p-3 bg-white border-t border-slate-200 flex items-center space-x-2">
        <input
          type="text"
          id="chat-message-input"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Skriv en melding..."
          className="flex-1 bg-slate-50 border border-slate-200 rounded-xl py-2.5 px-4 text-xs text-slate-900 focus:outline-none focus:border-[#004a99] focus:bg-white transition-all duration-200"
        />
        <button
          type="submit"
          id="send-chat-btn"
          className="bg-[#004a99] hover:bg-[#003d80] active:bg-[#003366] p-2.5 text-white rounded-xl shrink-0 transition-colors shadow-sm"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
