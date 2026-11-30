import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface ToastBannerProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function ToastBanner({ toast, onDismiss }: ToastBannerProps) {
  if (!toast) return null;

  const isError = toast.type === 'error';
  const isSuccess = toast.type === 'success';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      className="no-print fixed bottom-4 right-4 z-50 max-w-sm w-[calc(100%-2rem)] sm:w-auto"
    >
      <div
        className={`flex items-start gap-3 px-4 py-3 rounded-lg border shadow-lg text-xs sm:text-sm ${
          isError
            ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
            : isSuccess
            ? 'bg-[#F0FDFA] border-[#99F6E4] text-[#0F766E]'
            : 'bg-white border-[#E5E7EB] text-[#111827]'
        }`}
      >
        {isError ? (
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
        ) : (
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#0D9488]" />
        )}
        <p className="flex-1 font-medium leading-snug">{toast.text}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="p-0.5 rounded hover:bg-black/5 shrink-0 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
