import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

interface StatusBannerProps {
  variant: 'info' | 'success' | 'warning' | 'error';
  title?: string;
  message: string;
}

const VARIANT_CLASSES: Record<StatusBannerProps['variant'], string> = {
  info: 'border-brand-300 dark:border-brand-800 bg-brand-50 dark:bg-brand-950/60 text-brand-900 dark:text-brand-100',
  success:
    'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-100',
  warning:
    'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-100',
  error:
    'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/50 text-red-900 dark:text-red-100',
};

export function StatusBanner({ variant, title, message }: StatusBannerProps) {
  const Icon =
    variant === 'success' ? CheckCircle2 : variant === 'info' ? Info : AlertCircle;

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-md border px-3.5 py-2.5 text-sm ${VARIANT_CLASSES[variant]}`}
    >
      <Icon className="h-4 w-4 mt-0.5 shrink-0" />
      <div className="min-w-0">
        {title && <div className="font-medium">{title}</div>}
        <div className="leading-snug">{message}</div>
      </div>
    </div>
  );
}
