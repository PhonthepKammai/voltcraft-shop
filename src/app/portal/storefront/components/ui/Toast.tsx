import { CheckCircle2 } from "lucide-react";

interface ToastProps {
  message: string | null;
}

export default function Toast({ message }: ToastProps) {
  if (!message) return null;
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center">
      <div className="flex max-w-[260px] flex-col items-center gap-2 rounded-md bg-black/75 px-6 py-5 text-center text-sm text-white">
        <CheckCircle2 className="h-10 w-10 text-emerald-400" />
        {message}
      </div>
    </div>
  );
}
