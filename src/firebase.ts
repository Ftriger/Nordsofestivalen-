import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBv3A-9YxLiex_N-KXwaZmSh_E7CaLtK1I",
  authDomain: "gen-lang-client-0355261475.firebaseapp.com",
  projectId: "gen-lang-client-0355261475",
  storageBucket: "gen-lang-client-0355261475.firebasestorage.app",
  messagingSenderId: "417305958170",
  appId: "1:417305958170:web:ec9c01a01c6d0382a23ea3"
};

const app = initializeApp(firebaseConfig);
// Specify the custom firestoreDatabaseId "ai-studio-ddd72c18-f62a-464b-8647-c2d9222834a8"
export const db = getFirestore(app, "ai-studio-ddd72c18-f62a-464b-8647-c2d9222834a8");
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid || null,
      email: auth.currentUser?.email || null,
      emailVerified: auth.currentUser?.emailVerified || null,
      isAnonymous: auth.currentUser?.isAnonymous || null,
      tenantId: auth.currentUser?.tenantId || null,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
