'use client';

import { useEffect, useState } from 'react';
import { useAurelStore } from '@/store/useAurelStore';
import { Button } from '@/components/ui/Button';
import { FINANCING, FINANCING_LABEL, reservationSchema } from '@/lib/forms/schemas';
import { AVAILABILITY_LABEL } from '@/lib/format';
import { ChoiceGroup, CheckboxField, FormMessage, Honeypot, SelectField, SubmitButton, SuccessPanel, TextAreaField, TextField } from './fields';
import { ConsentLabel, UnitSummary, unitOptions } from './shared';
import { useSubmit } from './useSubmit';

const BOOLEANS = ['consent', 'acknowledge'];

const STEPS = [
  ['Request', 'You send this request. Nothing is reserved yet.'],
  ['Confirmation', 'A sales advisor checks live availability and sends the reservation agreement.'],
  ['Reserved', 'The residence is reserved only once the agreement is signed and the deposit is received.'],
];

export function ReservationForm({ unitId }: { unitId?: string }) {
  const inventory = useAurelStore((s) => s.inventory);
  const reservations = useAurelStore((s) => s.reservations);
  const addReservation = useAurelStore((s) => s.addReservation);
  const openForm = useAurelStore((s) => s.openForm);
  const [selected, setSelected] = useState(unitId ?? '');
  const unit = inventory?.units.find((u) => u.unitId === selected);
  const previous = reservations.find((r) => r.unitId === selected);
  const { errors, submitting, message, result, submitted, onSubmit } = useSubmit(reservationSchema, '/api/reservations', BOOLEANS);

  useEffect(() => {
    if (submitted && result?.reference) {
      addReservation({ unitId: submitted.unitId, reference: result.reference, at: new Date().toISOString() });
    }
  }, [submitted, result, addReservation]);

  if (submitted) {
    return (
      <SuccessPanel title="Request received." reference={result?.reference}>
        <p>{result?.message}</p>
        <p className="border-l border-champagne pl-4 text-ivory/80">
          Residence {submitted.unitId} remains listed as{' '}
          <span className="font-semibold text-ivory">{AVAILABILITY_LABEL[(result?.availability as 'available') ?? 'available']}</span> until our sales team
          confirms your reservation in writing. Nothing has been charged.
        </p>
      </SuccessPanel>
    );
  }

  const unavailable = unit && unit.availability !== 'available';

  return (
    <div>
      {unit && <UnitSummary unit={unit} />}
      <ol className="mb-8 grid grid-cols-1 gap-px border border-[var(--hairline)] bg-[var(--hairline)] sm:grid-cols-3">
        {STEPS.map(([title, body], i) => (
          <li key={title} className="bg-obsidian px-4 py-4">
            <p className="eyebrow text-champagne">
              {String(i + 1).padStart(2, '0')} &middot; {title}
            </p>
            <p className="mt-2 text-[12px] leading-relaxed text-ivory/60">{body}</p>
          </li>
        ))}
      </ol>
      {previous && !unavailable && (
        <p className="mb-6 border border-champagne/40 bg-champagne/10 px-4 py-3 text-[13px] text-ivory/85">
          You already requested this residence on {new Date(previous.at).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })} (reference{' '}
          <span className="font-semibold tracking-[0.12em]">{previous.reference}</span>). It is awaiting confirmation. You can send another request if your details changed.
        </p>
      )}
      {unavailable ? (
        <div className="space-y-5">
          <p className="text-[14px] leading-relaxed text-ivory/75">
            Residence {unit.code} is currently <span className="font-semibold text-ivory">{AVAILABILITY_LABEL[unit.availability].toLowerCase()}</span> and cannot be
            reserved. We can add you to the waiting list or suggest similar residences.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => openForm('inquiry', unit.unitId)}>Join the waiting list</Button>
            <Button variant="ghost" onClick={() => setSelected('')}>
              Choose another residence
            </Button>
          </div>
        </div>
      ) : (
        <form noValidate onSubmit={onSubmit} className="relative space-y-6">
          <Honeypot />
          <SelectField
            name="unitId"
            label="Residence"
            required
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            placeholder="Choose an available residence"
            options={unitOptions(inventory?.units ?? [], (u) => u.availability === 'available')}
            error={errors.unitId}
          />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <TextField name="name" label="Full legal name" autoComplete="name" required error={errors.name} />
            <TextField name="email" label="Email" type="email" autoComplete="email" inputMode="email" required error={errors.email} />
            <TextField name="phone" label="Phone" type="tel" autoComplete="tel" inputMode="tel" required error={errors.phone} />
            <TextField name="country" label="Country of residence" autoComplete="country-name" required error={errors.country} />
          </div>
          <ChoiceGroup
            name="financing"
            label="Financing"
            required
            defaultValue="mortgage"
            columns={3}
            options={FINANCING.map((v) => ({ value: v, label: FINANCING_LABEL[v] }))}
            error={errors.financing}
          />
          <TextAreaField name="message" label="Notes for the sales team" rows={3} error={errors.message} />
          <CheckboxField
            name="acknowledge"
            label="I understand this is a reservation request, not a confirmed reservation. The residence stays available to others until AUREL confirms in writing."
            error={errors.acknowledge}
          />
          <CheckboxField name="consent" label={<ConsentLabel />} error={errors.consent} />
          <FormMessage message={message} />
          <SubmitButton submitting={submitting}>Submit Reservation Request</SubmitButton>
        </form>
      )}
    </div>
  );
}
