import React from 'react';
import Link from 'next/link';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { SiteFooter, SiteHeader } from '@/components/marketing/SiteShell';
import { PublicConversionChrome } from '@/components/marketing/WhatsAppFloatingButton';

function cn(...inputs: Array<string | undefined | null | false>) {
  return twMerge(clsx(inputs));
}

export function MarketingPageShell({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('hu-platform flex min-h-screen flex-col bg-canvas-100 text-charcoal-900', className)}>
      <SiteHeader />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      <PublicConversionChrome />
    </div>
  );
}

export function PageContainer({
  children,
  size = 'default',
  className,
}: {
  children: React.ReactNode;
  size?: 'default' | 'narrow' | 'medium';
  className?: string;
}) {
  const widths = {
    default: 'max-w-7xl',
    medium: 'max-w-5xl',
    narrow: 'max-w-3xl',
  };
  return <div className={cn('mx-auto w-full px-4 sm:px-6 lg:px-8', widths[size], className)}>{children}</div>;
}

export function PageSection({
  children,
  surface = 'canvas',
  spacing = 'default',
  className,
}: {
  children: React.ReactNode;
  surface?: 'canvas' | 'white' | 'tint' | 'plum';
  spacing?: 'default' | 'compact' | 'hero';
  className?: string;
}) {
  const surfaces = {
    canvas: 'bg-canvas-100 text-charcoal-900',
    white: 'border-y border-canvas-300 bg-white text-charcoal-900',
    tint: 'bg-gradient-to-b from-white via-canvas-100 to-mauve-100/60 text-charcoal-900',
    plum: 'bg-gradient-to-br from-plum-900 via-plum-800 to-plum-950 text-white',
  };
  const paddings = {
    hero: 'py-14 sm:py-20 lg:py-24',
    default: 'py-14 sm:py-20',
    compact: 'py-10 sm:py-14',
  };

  return <section className={cn(surfaces[surface], paddings[spacing], className)}>{children}</section>;
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  align = 'center',
  titleAs = 'h2',
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: 'center' | 'left';
  titleAs?: 'h1' | 'h2';
  className?: string;
}) {
  const TitleTag = titleAs;
  return (
    <div className={cn(align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl', className)}>
      {eyebrow && (
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-champagne-700">
          {eyebrow}
        </p>
      )}
      <TitleTag
        className={cn(
          'mt-2 font-serif font-semibold text-plum-950',
          titleAs === 'h1' ? 'hu-display-h1' : 'hu-display-h2',
        )}
      >
        {title}
      </TitleTag>
      {description && (
        <p className="mt-4 text-base leading-relaxed text-charcoal-700">{description}</p>
      )}
    </div>
  );
}

export function ActionLink({
  href,
  variant = 'primary',
  size = 'md',
  className,
  children,
}: {
  href: string;
  variant?: 'primary' | 'outline' | 'champagne' | 'ghostDark';
  size?: 'md' | 'lg';
  className?: string;
  children: React.ReactNode;
}) {
  const variants = {
    primary: 'bg-plum-800 text-white shadow-soft hover:bg-plum-900 border border-plum-800',
    outline: 'border border-canvas-300 bg-white text-plum-900 hover:bg-mauve-100',
    champagne: 'bg-champagne-500 text-charcoal-900 font-semibold shadow-sm hover:bg-champagne-300',
    ghostDark: 'border border-champagne-300/60 bg-white/10 text-white hover:bg-white/20',
  };
  const sizes = {
    md: 'min-h-[44px] px-5 py-2.5 text-sm',
    lg: 'min-h-[48px] px-6 py-3 text-base',
  };

  return (
    <Link
      href={href}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors whitespace-nowrap',
        variants[variant],
        sizes[size],
        className,
      )}
    >
      {children}
    </Link>
  );
}
