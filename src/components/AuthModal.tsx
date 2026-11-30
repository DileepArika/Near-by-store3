import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  ConfirmationResult,
  GoogleAuthProvider,
  RecaptchaVerifier,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { ArrowLeft, KeyRound, Loader2, Mail, Phone, UserPlus, X } from 'lucide-react';
import {
  auth,
  db,
  formatFirebaseError,
  isFirebaseConfigured,
} from '../firebase';
import { Logo } from './Logo';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthComplete: () => void;
  contextMessage?: string | null;
}

type AuthMode = 'login' | 'signup';
type LoginMethod = 'otp' | 'email';

export function AuthModal({
  isOpen,
  onClose,
  onAuthComplete,
  contextMessage,
}: AuthModalProps) {
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [loginMethod, setLoginMethod] = useState<LoginMethod>('email');

  // Mobile OTP state (Firebase Phone Auth uses 6-digit SMS verification codes)
  const [mobile, setMobile] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [otpCustomerName, setOtpCustomerName] = useState('');
  const [confirmationResult, setConfirmationResult] =
    useState<ConfirmationResult | null>(null);
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);

  // Email/Password state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Create Account state
  const [signupName, setSignupName] = useState('');
  const [signupMobile, setSignupMobile] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearRecaptcha = () => {
    if (recaptchaVerifierRef.current) {
      try {
        recaptchaVerifierRef.current.clear();
      } catch {
        // Ignore cleanup errors
      }
      recaptchaVerifierRef.current = null;
    }
  };

  useEffect(() => {
    if (!isOpen) {
      setError(null);
      setOtpSent(false);
      setOtpInput('');
      setConfirmationResult(null);
      setIsSubmitting(false);
      clearRecaptcha();
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      clearRecaptcha();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSendOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isFirebaseConfigured) {
      setError(
        'Firebase keys are not configured. Please update firebaseConfig in src/firebase.ts.'
      );
      return;
    }

    const cleaned = mobile.replace(/\D/g, '');
    if (cleaned.length !== 10) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    setIsSubmitting(true);
    try {
      clearRecaptcha();
      const verifier = new RecaptchaVerifier(auth, 'nbs-recaptcha-container', {
        size: 'invisible',
      });
      recaptchaVerifierRef.current = verifier;

      const phoneE164 = `+91${cleaned}`;
      const result = await signInWithPhoneNumber(auth, phoneE164, verifier);
      setMobile(cleaned);
      setConfirmationResult(result);
      setOtpSent(true);
      setOtpInput('');
    } catch (err) {
      clearRecaptcha();
      setError(formatFirebaseError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!confirmationResult) {
      setError('OTP session expired. Please request a new OTP.');
      return;
    }

    const code = otpInput.replace(/\D/g, '');
    if (code.length !== 6) {
      setError('Please enter the 6-digit OTP code sent via SMS.');
      return;
    }

    setIsSubmitting(true);
    try {
      const cred = await confirmationResult.confirm(code);
      const cleanName = otpCustomerName.trim();

      if (cleanName) {
        await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
      }

      const profileName =
        cleanName || cred.user.displayName || `Customer (${mobile.slice(-4)})`;

      await setDoc(
        doc(db, 'users', cred.user.uid),
        {
          uid: cred.user.uid,
          name: profileName,
          mobile,
          email: cred.user.email || '',
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ).catch((err) => {
        console.warn('Could not persist user profile:', err);
      });

      onAuthComplete();
    } catch (err) {
      setError(formatFirebaseError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEmailLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isFirebaseConfigured) {
      setError(
        'Firebase keys are not configured. Please update firebaseConfig in src/firebase.ts.'
      );
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      await signInWithEmailAndPassword(auth, cleanEmail, password);
      onAuthComplete();
    } catch (err) {
      setError(formatFirebaseError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateAccount = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isFirebaseConfigured) {
      setError(
        'Firebase keys are not configured. Please update firebaseConfig in src/firebase.ts.'
      );
      return;
    }

    const cleanName = signupName.trim();
    const cleanMobile = signupMobile.replace(/\D/g, '');
    const cleanEmail = signupEmail.trim().toLowerCase();

    if (cleanName.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (cleanMobile.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (signupPassword.length < 6) {
      setError('Please set a password of at least 6 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      const cred = await createUserWithEmailAndPassword(
        auth,
        cleanEmail,
        signupPassword
      );
      await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});

      await setDoc(
        doc(db, 'users', cred.user.uid),
        {
          uid: cred.user.uid,
          name: cleanName,
          mobile: cleanMobile,
          email: cleanEmail,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      // Send verification email in background (non-blocking)
      sendEmailVerification(cred.user).catch(() => {});

      onAuthComplete();
    } catch (err) {
      setError(formatFirebaseError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);

    if (!isFirebaseConfigured) {
      setError(
        'Firebase keys are not configured. Please update firebaseConfig in src/firebase.ts.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, provider);

      const userRef = doc(db, 'users', cred.user.uid);
      const existingSnap = await getDoc(userRef).catch(() => null);
      if (!existingSnap || !existingSnap.exists()) {
        const displayName =
          cred.user.displayName ||
          (cred.user.email ? cred.user.email.split('@')[0] : '') ||
          'Store Customer';
        await setDoc(userRef, {
          uid: cred.user.uid,
          name: displayName,
          email: cred.user.email || '',
          updatedAt: serverTimestamp(),
        }).catch((err) => {
          console.warn('Could not persist Google user profile:', err);
        });
      }

      onAuthComplete();
    } catch (err) {
      setError(formatFirebaseError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div
        className="fixed inset-0 bg-[#111827]/45 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md bg-white border border-[#E5E7EB] rounded-lg shadow-xl overflow-hidden">
        {/* Top Modal Header */}
        <div className="px-6 py-4 border-b border-[#E5E7EB] flex items-center justify-between bg-[#F9FAFB]">
          <Logo />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close login modal"
            className="p-1.5 text-[#6B7280] hover:text-[#111827] hover:bg-[#E5E7EB]/60 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          {/* Context Banner if triggered from Buy Now / Checkout */}
          {contextMessage && (
            <div className="mb-4 px-3.5 py-2.5 bg-[#F0FDFA] border border-[#99F6E4] rounded-lg text-xs font-medium text-[#0F766E]">
              {contextMessage}
            </div>
          )}

          {/* Mode Header & Toggle */}
          <div className="flex items-center justify-between gap-3 mb-5">
            <div>
              <h2
                id="auth-modal-title"
                className="text-lg font-bold text-[#111827]"
              >
                {authMode === 'login' ? 'Customer Login' : 'Create Account'}
              </h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                {authMode === 'login'
                  ? 'Sign in to book delivery slots and view invoices.'
                  : 'Register once for faster neighborhood checkouts.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setAuthMode(authMode === 'login' ? 'signup' : 'login');
                setError(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D9488] hover:text-[#0F766E] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {authMode === 'login' ? 'Create Account' : 'Back to Login'}
              </span>
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 px-3.5 py-2.5 bg-[#FEF2F2] border border-[#FECACA] rounded-lg text-xs font-medium text-[#B91C1C] leading-relaxed"
            >
              {error}
            </div>
          )}

          {/* Primary Instant Google Sign-In */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isSubmitting}
            className="w-full h-10 px-4 inline-flex items-center justify-center gap-2.5 text-sm font-semibold text-[#111827] bg-white hover:bg-[#F9FAFB] border border-[#E5E7EB] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            <svg
              className="w-4 h-4 shrink-0"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          <div className="relative my-4 flex items-center">
            <div className="flex-1 border-t border-[#E5E7EB]" />
            <span className="px-3 text-[11px] font-medium uppercase tracking-wider text-[#6B7280]">
              or
            </span>
            <div className="flex-1 border-t border-[#E5E7EB]" />
          </div>

          {authMode === 'login' ? (
            <>
              {/* Login Method Switcher */}
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#F4F6F8] border border-[#E5E7EB] rounded-lg mb-5">
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod('email');
                    setError(null);
                  }}
                  className={`h-9 flex items-center justify-center gap-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    loginMethod === 'email'
                      ? 'bg-white text-[#111827] shadow-xs border border-[#E5E7EB]'
                      : 'text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Email & Password</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod('otp');
                    setError(null);
                  }}
                  className={`h-9 flex items-center justify-center gap-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    loginMethod === 'otp'
                      ? 'bg-white text-[#111827] shadow-xs border border-[#E5E7EB]'
                      : 'text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Mobile OTP</span>
                </button>
              </div>

              {loginMethod === 'otp' ? (
                !otpSent ? (
                  <form onSubmit={handleSendOtp} className="space-y-4">
                    <div>
                      <label
                        htmlFor="login-mobile"
                        className="block text-xs font-semibold text-[#374151] mb-1.5"
                      >
                        Mobile Number
                      </label>
                      <div className="flex">
                        <span className="inline-flex items-center px-3 h-10 bg-[#F4F6F8] border border-r-0 border-[#E5E7EB] rounded-l-lg text-sm font-semibold text-[#374151] tabular-nums">
                          +91
                        </span>
                        <input
                          id="login-mobile"
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          value={mobile}
                          onChange={(e) =>
                            setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))
                          }
                          placeholder="9876543210"
                          className="flex-1 h-10 px-3 bg-white border border-[#E5E7EB] rounded-r-lg text-sm text-[#111827] tabular-nums focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                          required
                        />
                      </div>
                      <p className="mt-1.5 text-[11px] text-[#6B7280]">
                        Requires Firebase Blaze plan for SMS OTP. Use Google or Email & Password for free access.
                      </p>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full h-10 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                    >
                      {isSubmitting && (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      )}
                      <span>{isSubmitting ? 'Sending OTP...' : 'Send SMS OTP'}</span>
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyOtp} className="space-y-4">
                    <div className="flex items-center justify-between text-xs text-[#4B5563]">
                      <span>
                        OTP sent to{' '}
                        <strong className="text-[#111827] tabular-nums">
                          +91 {mobile}
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setOtpSent(false);
                          setConfirmationResult(null);
                          setError(null);
                        }}
                        className="inline-flex items-center gap-1 text-[#0D9488] font-semibold hover:underline cursor-pointer"
                      >
                        <ArrowLeft className="w-3 h-3" />
                        Change
                      </button>
                    </div>

                    <div>
                      <label
                        htmlFor="otp-name"
                        className="block text-xs font-semibold text-[#374151] mb-1.5"
                      >
                        Your Name (for delivery & invoice)
                      </label>
                      <input
                        id="otp-name"
                        type="text"
                        value={otpCustomerName}
                        onChange={(e) => setOtpCustomerName(e.target.value)}
                        placeholder="e.g. Ananya Verma"
                        className="w-full h-10 px-3 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111827] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="login-otp"
                        className="block text-xs font-semibold text-[#374151] mb-1.5"
                      >
                        Enter 6-Digit SMS OTP
                      </label>
                      <input
                        id="login-otp"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={otpInput}
                        onChange={(e) =>
                          setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))
                        }
                        placeholder="••••••"
                        className="w-full h-10 px-3 bg-white border border-[#E5E7EB] rounded-lg text-center text-base font-bold tracking-[0.35em] text-[#111827] tabular-nums focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                        required
                      />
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
                        {isSubmitting ? 'Verifying...' : 'Verify & Continue'}
                      </span>
                    </button>
                  </form>
                )
              ) : (
                <form onSubmit={handleEmailLogin} className="space-y-4">
                  <div>
                    <label
                      htmlFor="login-email"
                      className="block text-xs font-semibold text-[#374151] mb-1.5"
                    >
                      Email Address
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="rahul@example.com"
                      className="w-full h-10 px-3 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111827] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-semibold text-[#374151] mb-1.5"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="login-password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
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
                    <span>{isSubmitting ? 'Signing In...' : 'Sign In'}</span>
                  </button>
                </form>
              )}
            </>
          ) : (
            <form onSubmit={handleCreateAccount} className="space-y-3.5">
              <div>
                <label
                  htmlFor="signup-name"
                  className="block text-xs font-semibold text-[#374151] mb-1"
                >
                  Full Name
                </label>
                <input
                  id="signup-name"
                  type="text"
                  value={signupName}
                  onChange={(e) => setSignupName(e.target.value)}
                  placeholder="Priya Nair"
                  className="w-full h-10 px-3 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111827] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="signup-mobile"
                  className="block text-xs font-semibold text-[#374151] mb-1"
                >
                  Mobile Number
                </label>
                <div className="flex">
                  <span className="inline-flex items-center px-3 h-10 bg-[#F4F6F8] border border-r-0 border-[#E5E7EB] rounded-l-lg text-sm font-semibold text-[#374151] tabular-nums">
                    +91
                  </span>
                  <input
                    id="signup-mobile"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={signupMobile}
                    onChange={(e) =>
                      setSignupMobile(e.target.value.replace(/\D/g, '').slice(0, 10))
                    }
                    placeholder="9876543210"
                    className="flex-1 h-10 px-3 bg-white border border-[#E5E7EB] rounded-r-lg text-sm text-[#111827] tabular-nums focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="signup-email"
                  className="block text-xs font-semibold text-[#374151] mb-1"
                >
                  Email Address
                </label>
                <input
                  id="signup-email"
                  type="email"
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                  placeholder="priya@example.com"
                  className="w-full h-10 px-3 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111827] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="signup-password"
                  className="block text-xs font-semibold text-[#374151] mb-1"
                >
                  Password
                </label>
                <input
                  id="signup-password"
                  type="password"
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full h-10 px-3 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111827] focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-10 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-60 rounded-lg transition-colors cursor-pointer mt-1"
              >
                {isSubmitting && (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                )}
                <span>
                  {isSubmitting
                    ? 'Creating Account...'
                    : 'Create Account & Continue'}
                </span>
              </button>
            </form>
          )}
        </div>

        {/* Dedicated mount point for Firebase Phone Auth RecaptchaVerifier */}
        <div id="nbs-recaptcha-container" />
      </div>
    </div>
  );
}
