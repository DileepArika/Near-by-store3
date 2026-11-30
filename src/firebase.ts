import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
} from 'firebase/firestore';
import appletConfig from '../firebase-applet-config.json';

/**
 * Firebase Project Configuration
 * Pre-populated from firebase-applet-config.json.
 * To connect a different Firebase project for Vercel deployment, paste your
 * Firebase Console Web App config keys directly below or update firebase-applet-config.json.
 */
export const firebaseConfig = {
  apiKey: appletConfig.apiKey || 'YOUR_FIREBASE_API_KEY',
  authDomain: appletConfig.authDomain || 'YOUR_PROJECT_ID.firebaseapp.com',
  projectId: appletConfig.projectId || 'YOUR_PROJECT_ID',
  storageBucket: appletConfig.storageBucket || 'YOUR_PROJECT_ID.firebasestorage.app',
  messagingSenderId: appletConfig.messagingSenderId || 'YOUR_MESSAGING_SENDER_ID',
  appId: appletConfig.appId || 'YOUR_FIREBASE_APP_ID',
  firestoreDatabaseId: appletConfig.firestoreDatabaseId || '(default)',
};

export const ADMIN_EMAILS = [
  'admin@nearbystore.com',
  'nagendraarika2488@gmail.com',
] as const;

export function isDesignatedAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.trim().toLowerCase() as (typeof ADMIN_EMAILS)[number]);
}

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    !firebaseConfig.apiKey.startsWith('YOUR_') &&
    firebaseConfig.projectId &&
    !firebaseConfig.projectId.startsWith('YOUR_')
);

const app = initializeApp(firebaseConfig);

export const db =
  firebaseConfig.firestoreDatabaseId &&
  firebaseConfig.firestoreDatabaseId !== '(default)'
    ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
    : getFirestore(app);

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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function formatFirebaseError(error: unknown): string {
  if (!isFirebaseConfigured) {
    return 'Firebase is not configured yet. Please add your firebaseConfig keys in src/firebase.ts.';
  }

  const raw = error instanceof Error ? error.message : String(error);

  if (raw.includes('auth/operation-not-allowed')) {
    return 'This sign-in method is not enabled in Firebase Console yet. Enable Email/Password under Authentication -> Sign-in method, or use Continue with Google.';
  }
  if (raw.includes('auth/popup-closed-by-user') || raw.includes('auth/cancelled-popup-request')) {
    return 'Google sign-in was cancelled. Please try again.';
  }
  if (raw.includes('auth/popup-blocked')) {
    return 'Sign-in pop-up was blocked by your browser. Please allow pop-ups for this site and try again.';
  }
  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password')) {
    return 'Invalid email or password. Please check your credentials and try again.';
  }
  if (raw.includes('auth/user-not-found')) {
    return 'No account found with this email. Please create an account first.';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (raw.includes('auth/weak-password')) {
    return 'Password is too weak. Please use at least 6 characters.';
  }
  if (raw.includes('auth/invalid-verification-code')) {
    return 'Incorrect 6-digit OTP code. Please check the SMS and try again.';
  }
  if (raw.includes('auth/code-expired')) {
    return 'This OTP has expired. Please request a new code.';
  }
  if (raw.includes('auth/too-many-requests')) {
    return 'Too many attempts. Please wait a moment before trying again.';
  }
  if (raw.includes('auth/captcha-check-failed') || raw.includes('auth/unauthorized-domain')) {
    return 'Sign-in domain is not authorized. Add this domain under Firebase Console -> Authentication -> Settings -> Authorized domains.';
  }
  if (raw.includes('permission-denied') || raw.includes('Missing or insufficient permissions')) {
    return 'Permission denied by Firestore rules. If you are an Admin, ensure your admin email is verified or listed in the admins collection.';
  }
  if (raw.includes('the client is offline') || raw.includes('unavailable')) {
    return 'Unable to reach Cloud Firestore. Please check your internet connection and Firebase project configuration.';
  }

  return raw;
}

export async function testFirestoreConnection(): Promise<{
  ok: boolean;
  message?: string;
}> {
  if (!isFirebaseConfigured) {
    return {
      ok: false,
      message: 'Firebase configuration keys are missing.',
    };
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return { ok: true };
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      return {
        ok: false,
        message: 'Could not connect to Cloud Firestore (client is offline). Please verify your Firebase config.',
      };
    }
    return { ok: true };
  }
}
