'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { FormHost } from '@/components/forms/FormHost';
import { SalesPanels } from '@/components/sales/SalesPanels';
import { Toast } from '@/components/ui/Toast';
import { Wordmark } from '@/components/ui/Wordmark';
import { Navigation } from './Navigation';

export function SiteShell({ children, footer = true }: { children: ReactNode; footer?: boolean }) {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[90] focus:bg-champagne focus:px-4 focus:py-2 focus:text-obsidian">
        Skip to content
      </a>
      <Navigation variant="site" />
      <main id="main">{children}</main>
      {footer && <SiteFooter />}
      <SalesPanels showTray />
      <FormHost />
      <Toast />
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--hairline)] bg-obsidian">
      <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-12 px-5 py-16 sm:px-8 md:grid-cols-4 lg:px-10">
        <div className="md:col-span-2">
          <Wordmark />
          <p className="mt-6 max-w-md text-sm leading-relaxed text-ivory/60">
            AUREL is a fictional residential development created to demonstrate an interactive architectural showroom. All prices,
            availability and specifications shown are sample data and do not constitute an offer.
          </p>
        </div>
        <div>
          <p className="eyebrow mb-4 text-champagne">Explore</p>
          <ul className="space-y-2.5 text-sm text-ivory/75">
            <li><Link className="hover:text-ivory" href="/">3D Showroom</Link></li>
            <li><Link className="hover:text-ivory" href="/architecture">Architecture</Link></li>
            <li><Link className="hover:text-ivory" href="/residences">All Residences</Link></li>
            <li><Link className="hover:text-ivory" href="/?view=amenities">Amenities</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow mb-4 text-champagne">Sales Gallery</p>
          <address className="space-y-1 text-sm not-italic leading-relaxed text-ivory/75">
            <span className="block">1 Aurel Promenade</span>
            <span className="block">Marina District, Port Calder</span>
            <span className="block pt-2 text-ivory/50">By appointment, daily 10:00 &ndash; 19:00</span>
          </address>
        </div>
      </div>
      <div className="border-t border-[var(--hairline)]">
        <p className="mx-auto max-w-[1600px] px-5 py-6 text-[10px] uppercase tracking-[0.24em] text-ivory/40 sm:px-8 lg:px-10">
          Sample development &middot; Demonstration data only
        </p>
      </div>
    </footer>
  );
}
