'use client';

import React, { useEffect, useId, useRef } from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: Array<string | undefined | null | false>) {
  return twMerge(clsx(inputs));
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  const variants: Record<string, string> = {
    primary:
      'bg-[var(--hu-brand-primary)] text-white hover:bg-[var(--hu-brand-hover)] active:bg-[var(--hu-brand-deep)] shadow-sm border border-[var(--hu-brand-primary)]',
    secondary:
      'bg-[var(--hu-accent-gold)] text-[var(--hu-text-primary)] hover:bg-champagne-600 hover:text-white border border-[var(--hu-accent-gold)] font-semibold',
    outline:
      'bg-white/95 text-[var(--hu-brand-primary)] border border-[var(--hu-border-strong)] hover:bg-[var(--hu-bg-tint)]/35',
    ghost:
      'bg-transparent text-[var(--hu-text-secondary)] hover:bg-[var(--hu-bg-tint)]/45',
    danger:
      'bg-red-700 text-white hover:bg-red-800 border border-red-700',
  };

  const sizes: Record<string, string> = {
    sm: 'min-h-[38px] px-3.5 py-1.5 text-sm',
    md: 'min-h-[44px] px-5 py-2.5 text-sm',
    lg: 'min-h-[48px] px-6 py-3 text-base',
  };

  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-[var(--hu-border-subtle)] bg-white/95 shadow-card',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function Badge({
  variant = 'default',
  className,
  children,
}: {
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'gold' | 'maroon' | 'plum' | 'champagne';
  className?: string;
  children: React.ReactNode;
}) {
  const styles: Record<string, string> = {
    default: 'bg-[var(--hu-bg-tint)]/55 text-[var(--hu-text-secondary)]',
    success: 'bg-emerald-100 text-emerald-900 border border-emerald-200',
    warning: 'bg-amber-100 text-amber-900 border border-amber-200',
    danger: 'bg-red-100 text-red-900 border border-red-200',
    gold: 'bg-champagne-100 text-champagne-700 border border-champagne-300',
    champagne: 'bg-champagne-100 text-champagne-700 border border-champagne-300',
    maroon: 'bg-maroon-50 text-maroon-800 border border-maroon-100',
    plum: 'bg-plum-50 text-plum-800 border border-plum-200',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium',
        styles[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export function Input({ label, hint, error, id, className, ...props }: InputProps) {
  const autoId = useId();
  const inputId = id || autoId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errId = error ? `${inputId}-err` : undefined;
  const describedBy = [hintId, errId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-[var(--hu-text-primary)]">
          {label}
          {props.required && <span className="ml-0.5 text-[var(--hu-brand-primary)]" aria-hidden="true">*</span>}
        </label>
      )}
      {hint && (
        <span id={hintId} className="text-xs text-[var(--hu-text-muted)]">
          {hint}
        </span>
      )}
      <input
        id={inputId}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        className={cn(
          'min-h-[46px] w-full rounded-xl border border-[var(--hu-border-subtle)] bg-white px-3.5 py-2.5 text-[var(--hu-text-primary)] placeholder:text-[var(--hu-text-muted)]/75 transition-colors focus:border-[var(--hu-brand-primary)]',
          error && 'border-red-600',
          className,
        )}
        {...props}
      />
      {error && (
        <span id={errId} role="alert" className="text-xs font-medium text-red-700">
          {error}
        </span>
      )}
    </div>
  );
}

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export function Textarea({ label, error, id, className, ...props }: TextareaProps) {
  const autoId = useId();
  const inputId = id || autoId;
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-[var(--hu-text-primary)]">
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        aria-invalid={error ? 'true' : undefined}
        className={cn(
          'min-h-[100px] w-full rounded-xl border border-[var(--hu-border-subtle)] bg-white px-3.5 py-2.5 text-[var(--hu-text-primary)] placeholder:text-[var(--hu-text-muted)]/75 focus:border-[var(--hu-brand-primary)]',
          error && 'border-red-600',
          className,
        )}
        {...props}
      />
      {error && <span role="alert" className="text-xs font-medium text-red-700">{error}</span>}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--hu-border-strong)] bg-[var(--hu-bg-canvas)]/70 px-6 py-10 text-center',
        className,
      )}
    >
      {icon && (
        <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--hu-bg-tint)]/60 text-[var(--hu-brand-primary)]">
          {icon}
        </div>
      )}
      <h3 className="font-serif text-xl font-semibold text-[var(--hu-brand-deep)]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[var(--hu-text-secondary)]">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function StateBanner({
  tone = 'info',
  title,
  description,
  action,
  className,
}: {
  tone?: 'info' | 'success' | 'warning' | 'error';
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  const toneClasses = {
    info: 'border-plum-200 bg-plum-50/80 text-plum-900',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-950',
    warning: 'border-amber-200 bg-amber-50 text-amber-950',
    error: 'border-red-200 bg-red-50 text-red-950',
  };
  const Icon =
    tone === 'success'
      ? CheckCircle2
      : tone === 'warning'
        ? AlertTriangle
        : tone === 'error'
          ? AlertCircle
          : Info;

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex flex-wrap items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-sm',
        toneClasses[tone],
        className,
      )}
    >
      <div className="flex items-start gap-2.5">
        <Icon className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <p className="font-semibold">{title}</p>
          {description && <p className="mt-0.5 text-xs opacity-90">{description}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function SkeletonCard({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <Card className={cn('p-6', className)} aria-busy="true" aria-label="Loading content">
      <div className="space-y-3 animate-pulse">
        <div className="h-5 w-1/3 rounded-lg bg-[var(--hu-bg-tint)]/65" />
        {Array.from({ length: lines }).map((_, idx) => (
          <div
            key={idx}
            className={cn(
              'h-3.5 rounded-lg bg-[var(--hu-bg-tint)]/45',
              idx === lines - 1 ? 'w-3/5' : 'w-full',
            )}
          />
        ))}
      </div>
    </Card>
  );
}

/**
 * Accessible native <dialog> modal adhering to modern-web-guidance:
 * - uses showModal() for top-layer + inert backdrop + Esc handling
 * - omits redundant role="dialog" / aria-modal
 * - uses closedby="any" when dismissible
 */
export function ModalDialog({
  open,
  onClose,
  title,
  children,
  maxWidthClass = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = '';
        onClose();
      }}
      className={cn(
        'w-[calc(100%-2rem)] rounded-2xl border border-[var(--hu-border-subtle)] bg-[var(--hu-bg-canvas)] p-0 text-[var(--hu-text-primary)] shadow-2xl',
        maxWidthClass,
      )}
    >
      <div className="flex items-center justify-between border-b border-[var(--hu-border-subtle)] px-6 py-4">
        <h1 id={titleId} className="font-serif text-2xl font-semibold text-[var(--hu-brand-deep)]">
          {title}
        </h1>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--hu-text-secondary)] hover:bg-[var(--hu-bg-tint)]/45"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="max-h-[78vh] overflow-y-auto p-6">{children}</div>
    </dialog>
  );
}
