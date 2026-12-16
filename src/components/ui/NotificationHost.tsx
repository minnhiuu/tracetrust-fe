import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import type React from 'react';
import { useEffect, useState } from 'react';

export type NotificationVariant = 'success' | 'error' | 'warning' | 'info';

interface NotificationItem {
  id: number;
  message: string;
  variant: NotificationVariant;
}

type Listener = (items: NotificationItem[]) => void;

let nextId = 1;
let queue: NotificationItem[] = [];
const listeners = new Set<Listener>();

function emit() {
  for (const listener of listeners) {
    listener([...queue]);
  }
}

function inferVariant(message: string): NotificationVariant {
  const lower = message.toLowerCase();
  if (lower.startsWith('lỗi') || lower.includes('không thể') || lower.includes('không gửi được') || lower.includes('không cập nhật được') || lower.includes('không đóng được')) {
    return 'error';
  }
  if (lower.includes('cần ') || lower.includes('phải ') || lower.includes('tạm đình chỉ') || lower.includes('thu hồi')) {
    return 'warning';
  }
  return 'success';
}

export function dismissNotification(id: number) {
  queue = queue.filter((item) => item.id !== id);
  emit();
}

export function notify(message: string, variant?: NotificationVariant) {
  const id = nextId++;
  const resolved = variant ?? inferVariant(message);
  queue = [...queue.slice(-2), { id, message, variant: resolved }];
  emit();
  window.setTimeout(() => dismissNotification(id), 4500);
}

notify.success = (message: string) => notify(message, 'success');
notify.error = (message: string) => notify(message, 'error');
notify.warning = (message: string) => notify(message, 'warning');
notify.info = (message: string) => notify(message, 'info');

const VARIANT_STYLES: Record<
  NotificationVariant,
  { border: string; iconBg: string; title: string; icon: React.ComponentType<{ className?: string }> }
> = {
  success: {
    border: 'border-l-4 border-l-[#1EB35A] border-slate-200',
    iconBg: 'bg-[#E8F8EE] text-[#148A43]',
    title: 'Thành công',
    icon: CheckCircle2,
  },
  error: {
    border: 'border-l-4 border-l-rose-500 border-slate-200',
    iconBg: 'bg-rose-50 text-rose-600',
    title: 'Có lỗi xảy ra',
    icon: XCircle,
  },
  warning: {
    border: 'border-l-4 border-l-amber-500 border-slate-200',
    iconBg: 'bg-amber-50 text-amber-600',
    title: 'Lưu ý',
    icon: AlertTriangle,
  },
  info: {
    border: 'border-l-4 border-l-blue-500 border-slate-200',
    iconBg: 'bg-blue-50 text-blue-600',
    title: 'Thông báo',
    icon: Info,
  },
};

export const NotificationHost: React.FC = () => {
  const [items, setItems] = useState<NotificationItem[]>(queue);

  useEffect(() => {
    listeners.add(setItems);
    return () => {
      listeners.delete(setItems);
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed top-4 right-4 z-[100] flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0 pointer-events-none"
    >
      {items.map((item) => {
        const style = VARIANT_STYLES[item.variant];
        const Icon = style.icon;
        return (
          <div
            key={item.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border bg-white p-3.5 shadow-lg shadow-slate-900/10 transition-all ${style.border}`}
          >
            <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${style.iconBg}`}>
              <Icon className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="text-xs font-semibold text-[#111827]">{style.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-[#6B7280]">{item.message}</p>
            </div>
            <button
              type="button"
              onClick={() => dismissNotification(item.id)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
              aria-label="Đóng thông báo"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default NotificationHost;

