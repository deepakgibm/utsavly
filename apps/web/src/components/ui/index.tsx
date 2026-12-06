'use client';

import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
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
      'bg-maroon-800 text-ivory-50 hover:bg-maroon-700 active:bg-maroon-900 shadow-sm border border-maroon-800',
    secondary:
      'bg-gold-500 text-ink-900 hover:bg-gold-600 hover:text-white border border-gold-500 font-semibold',
    outline:
      'bg-white/90 text-maroon-800 border border-ivory-300 hover:bg-ivory-100',
    ghost:
      'bg-transparent text-ink-700 hover:bg-ivory-200/70',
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
        'rounded-2xl border border-ivory-300/80 bg-white/95 shadow-card',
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
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'gold' | 'maroon';
  className?: string;
  children: React.ReactNode;
}) {
  const styles: Record<string, string> = {
    default: 'bg-ivory-200 text-ink-700',
    success: 'bg-emerald-100 text-emerald-800',
    warning: 'bg-amber-100 text-amber-800',
    danger: 'bg-red-100 text-red-800',
    gold: 'bg-gold-100 text-gold-700 border border-gold-300',
    maroon: 'bg-maroon-50 text-maroon-800 border border-maroon-100',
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
        <label htmlFor={inputId} className="text-sm font-medium text-ink-900">
          {label}
          {props.required && <span className="text-maroon-700 ml-0.5" aria-hidden="true">*</span>}
        </label>
      )}
      {hint && (
        <span id={hintId} className="text-xs text-ink-500">
          {hint}
        </span>
      )}
      <input
        id={inputId}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        className={cn(
          'min-h-[46px] w-full rounded-xl border border-ivory-300 bg-white px-3.5 py-2.5 text-ink-900 placeholder:text-ink-500/70 transition-colors focus:border-maroon-700',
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
        <label htmlFor={inputId} className="text-sm font-medium text-ink-900">
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        aria-invalid={error ? 'true' : undefined}
        className={cn(
          'min-h-[100px] w-full rounded-xl border border-ivory-300 bg-white px-3.5 py-2.5 text-ink-900 placeholder:text-ink-500/70 focus:border-maroon-700',
          error && 'border-red-600',
          className,
        )}
        {...props}
      />
      {error && <span role="alert" className="text-xs font-medium text-red-700">{error}</span>}
    </div>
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
        'w-[calc(100%-2rem)] rounded-2xl border border-ivory-300 bg-ivory-50 p-0 text-ink-900 shadow-2xl',
        maxWidthClass,
      )}
    >
      <div className="flex items-center justify-between border-b border-ivory-200 px-6 py-4">
        <h1 id={titleId} className="font-serif text-2xl font-semibold text-maroon-900">
          {title}
        </h1>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-700 hover:bg-ivory-200"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="max-h-[78vh] overflow-y-auto p-6">{children}</div>
    </dialog>
  );
}
