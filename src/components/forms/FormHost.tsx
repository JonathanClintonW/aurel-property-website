'use client';

import { useEffect } from 'react';
import { Modal } from '@/components/ui/Sheet';
import { MortgageCalculator } from '@/components/sales/MortgageCalculator';
import { useAurelStore, type FormKind } from '@/store/useAurelStore';
import type { Unit } from '@/lib/inventory/types';
import { ContactPanel } from './ContactPanel';
import { ReservationForm } from './ReservationForm';
import { SalesInquiryForm } from './SalesInquiryForm';
import { UnitSummary } from './shared';
import { ViewingForm } from './ViewingForm';

const META: Record<FormKind, (unit?: Unit) => { eyebrow: string; title: string; width: string }> = {
  viewing: (u) => ({ eyebrow: u ? `Residence ${u.code}` : 'Private appointment', title: 'Schedule a Viewing', width: 'max-w-2xl' }),
  inquiry: (u) => ({ eyebrow: u ? `Residence ${u.code}` : 'Sales gallery', title: 'Sales Inquiry', width: 'max-w-2xl' }),
  reservation: (u) => ({ eyebrow: u ? `Residence ${u.code}` : 'Reservations', title: 'Request a Reservation', width: 'max-w-2xl' }),
  contact: (u) => ({ eyebrow: u ? `Residence ${u.code}` : 'Contact', title: 'Speak with Sales', width: 'max-w-2xl' }),
  mortgage: (u) => ({ eyebrow: u ? `Residence ${u.code}` : 'Financing', title: 'Mortgage Estimate', width: 'max-w-3xl' }),
};

export function FormHost() {
  const form = useAurelStore((s) => s.form);
  const closeForm = useAurelStore((s) => s.closeForm);
  const inventory = useAurelStore((s) => s.inventory);
  const loadInventory = useAurelStore((s) => s.loadInventory);

  useEffect(() => {
    if (form && !inventory) void loadInventory();
  }, [form, inventory, loadInventory]);

  const unit = form?.unitId ? inventory?.units.find((u) => u.unitId === form.unitId) : undefined;
  const meta = form ? META[form.kind](unit) : { eyebrow: '', title: '', width: 'max-w-2xl' };
  const key = form ? `${form.kind}:${form.unitId ?? ''}` : 'none';

  return (
    <Modal open={form !== null} onClose={closeForm} title={meta.title} eyebrow={meta.eyebrow} width={meta.width}>
      {form?.kind === 'viewing' && (
        <div key={key}>
          {unit && <UnitSummary unit={unit} />}
          <ViewingForm unitId={form.unitId} />
        </div>
      )}
      {form?.kind === 'inquiry' && (
        <div key={key}>
          {unit && <UnitSummary unit={unit} />}
          <SalesInquiryForm unitId={form.unitId} />
        </div>
      )}
      {form?.kind === 'reservation' && <ReservationForm key={key} unitId={form.unitId} />}
      {form?.kind === 'contact' && <ContactPanel key={key} unitId={form.unitId} />}
      {form?.kind === 'mortgage' && (
        <div key={key}>
          {unit && <UnitSummary unit={unit} />}
          <MortgageCalculator price={unit?.price ?? 2000000} currency={unit?.currency ?? 'USD'} />
        </div>
      )}
    </Modal>
  );
}
