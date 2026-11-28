'use client';

import { Mail, MessageCircle, Phone } from 'lucide-react';
import { CONTACT, hasContactChannels, mailtoLink, telLink, whatsappLink } from '@/lib/contact';
import { SalesInquiryForm } from './SalesInquiryForm';

export function ContactPanel({ unitId }: { unitId?: string }) {
  const subject = unitId ? `AUREL – Residence ${unitId}` : 'AUREL – Sales inquiry';
  const channels = [
    CONTACT.email && { href: mailtoLink(subject), label: 'Email', value: CONTACT.email, icon: Mail, external: false },
    CONTACT.phone && { href: telLink(), label: 'Call', value: CONTACT.phone, icon: Phone, external: false },
    CONTACT.whatsapp && {
      href: whatsappLink(unitId ? `Hello AUREL, I would like to know more about Residence ${unitId}.` : 'Hello AUREL, I would like to know more about the residences.'),
      label: 'WhatsApp',
      value: `+${CONTACT.whatsapp}`,
      icon: MessageCircle,
      external: true,
    },
  ].filter(Boolean) as Array<{ href: string; label: string; value: string; icon: typeof Mail; external: boolean }>;

  return (
    <div className="space-y-9">
      <div className="grid grid-cols-1 gap-px border border-[var(--hairline)] bg-[var(--hairline)] sm:grid-cols-2">
        <div className="bg-obsidian px-5 py-5">
          <p className="eyebrow text-champagne">Sales Gallery</p>
          <p className="mt-3 text-[14px] leading-relaxed text-ivory/80">
            1 Aurel Promenade
            <br />
            Marina District, Port Calder
          </p>
          <p className="mt-2 text-[12px] text-ivory/50">By appointment, daily 10:00 &ndash; 19:00</p>
        </div>
        <div className="bg-obsidian px-5 py-5">
          <p className="eyebrow text-champagne">Direct</p>
          {hasContactChannels() ? (
            <ul className="mt-3 space-y-2">
              {channels.map((c) => (
                <li key={c.label}>
                  <a
                    href={c.href}
                    target={c.external ? '_blank' : undefined}
                    rel={c.external ? 'noopener noreferrer' : undefined}
                    className="group flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-ivory/80 transition-colors hover:text-champagne-soft"
                  >
                    <c.icon size={15} strokeWidth={1.5} className="text-champagne" />
                    <span className="label-caps text-ivory/50 group-hover:text-champagne-soft">{c.label}</span>
                    <span className="min-w-0 break-all">{c.value}</span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-[13px] leading-relaxed text-ivory/55">Send us a message below and an advisor will reply by your preferred channel.</p>
          )}
        </div>
      </div>
      <div>
        <p className="eyebrow mb-5 text-ivory/60">Send a message</p>
        <SalesInquiryForm unitId={unitId} defaultInterest={unitId ? 'purchase' : 'general'} submitLabel="Send Message" />
      </div>
    </div>
  );
}
