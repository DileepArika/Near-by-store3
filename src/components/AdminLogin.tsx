import { FormEvent, useState } from 'react';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { ArrowLeft, KeyRound, Loader2, Mail, ShieldCheck } from 'lucide-react';
import {
  ADMIN_EMAILS,
  auth,
  formatFirebaseError,
  isDesignatedAdminEmail,
  isFirebaseConfigured,
} from '../firebase';
import { Logo } from './Logo';

interface AdminLoginProps {
  onLoginSuccess: () => void;
  onBackToStore: () => void;
}

export function AdminLogin({ onLoginSuccess, onBackToStore }: AdminLoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isFirebaseConfigured) {
      setError(
        'Firebase keys are not configured. Please update firebaseConfig in src/firebase.ts.'
      );
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setError('Please enter your admin email and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      if (!isDesignatedAdminEmail(cred.user.email)) {
        await signOut(auth);
        setError(
          `Access denied. Only designated store administrator accounts (${ADMIN_EMAILS[0]}) can open the Admin Portal.`
        );
        return;
      }
      onLoginSuccess();
    } catch (err) {
      setError(formatFirebaseError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F8] flex flex-col justify-center px-4 py-10">
      <div className="w-full max-w-md mx-auto">
        <div className="mb-5">
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4B5563] hover:text-[#111827] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Customer Store</span>
          </button>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden shadow-xs">
          <div className="px-6 py-5 border-b border-[#E5E7EB] bg-[#F9FAFB] flex items-center justify-between">
            <Logo />
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D9488]">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Admin Portal</span>
            </span>
          </div>

          <div className="p-6">
            <h1 className="text-lg font-bold text-[#111827]">
              Store Manager Sign In
            </h1>
            <p className="text-xs text-[#6B7280] mt-1">
              Sign in with your Firebase-registered admin email ({ADMIN_EMAILS[0]}) to manage orders, categories, and store inventory.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-4 px-3.5 py-2.5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs font-medium text-[#B91C1C] leading-relaxed"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-xs font-semibold text-[#374151] mb-1.5"
                >
                  Admin Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@nearbystore.com"
                    className="w-full h-10 pl-9 pr-3 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111827] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-[#374151] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter admin password"
                    className="w-full h-10 pl-9 pr-3 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111827] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-10 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                {isSubmitting && (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                )}
                <span>
                  {isSubmitting
                    ? 'Verifying Admin...'
                    : 'Sign In to Admin Dashboard'}
                </span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
