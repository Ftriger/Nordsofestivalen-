export interface Event {
  id: string;
  day: string; // e.g. "Lørdag", "Søndag", etc.
  time: string; // e.g. "14:00 - 15:30"
  title: string;
  description: string;
  location: string;
  type: 'concert' | 'parade' | 'ceremony' | 'social' | 'other';
  bands?: string[]; // list of band IDs performing in this event
  department?: 'I' | 'II' | 'begge'; // which department of the festival
}

export interface Band {
  id: string;
  name: string;
  origin: string; // Norway, Sweden, Denmark, etc.
  memberCount: number;
  contactPerson: string;
  phone: string;
  email: string;
  category: string; // e.g. Skolekorps, Brass Band, Janitsjar, Kor
  about: string;
  accessCode: string; // unique code used to login
  logoUrl?: string;
  department?: 'I' | 'II' | 'begge'; // which department they are registered in
}

export interface Message {
  id: string;
  senderId: string; // band.id or "admin"
  senderName: string; // band.name or "Arrangør / Administrator"
  text: string;
  timestamp: string; // ISO string
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  timestamp: string; // ISO string
  targetBandId: string; // "all" or specific band.id
}

export type UserRole = 'guest' | 'band' | 'admin';

export interface UserSession {
  role: UserRole;
  bandId?: string; // set if role === 'band'
  bandName?: string; // set if role === 'band'
}
