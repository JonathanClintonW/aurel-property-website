'use client';

import { CalendarPlus } from 'lucide-react';
import { useMemo } from 'react';
import { useAurelStore } from '@/store/useAurelStore';
import { TIME_SLOTS, addDays, localDateString, viewingSchema, type ViewingData } from '@/lib/forms/schemas';
import { ChoiceGroup, CheckboxField, FormMessage, Honeypot, SelectField, SubmitButton, SuccessPanel, TextAreaField, TextField } from './fields';
import { ConsentLabel, unitOptions } from './shared';
import { useSubmit } from './useSubmit';
import { NO_UNITS } from '@/store/useAurelStore';

const BOOLEANS = ['consent'];

function icsFor(data: ViewingData, reference?: string): string {
  const [y, m, d] = data.date.split('-');
  const [hh, mm] = data.time.split(':');
  const start = `${y}${m}${d}T${hh}${mm}00`;
  const endDate = new Date(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm) + 45);
  const pad = (v: number) => String(v).padStart(2, '0');
  const end = `${endDate.getFullYear()}${pad(endDate.getMonth() + 1)}${pad(endDate.getDate())}T${pad(endDate.getHours())}${pad(endDate.getMinutes())}00`;
  const where = data.viewingType === 'video' ? 'Video call (link to follow)' : 'AUREL Sales Gallery, 1 Aurel Promenade, Port Calder';
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AUREL//Showroom//EN',
    'BEGIN:VEVENT',
    `UID:${reference ?? start}@aurel.example`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:AUREL viewing request${data.unitId ? ` – Residence ${data.unitId}` : ''} (awaiting confirmation)`,
    `LOCATION:${where}`,
    'STATUS:TENTATIVE',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(lines.join('\r\n'))}`;
}

export function ViewingForm({ unitId }: { unitId?: string }) {
  const units = useAurelStore((s) => s.inventory?.units ?? NO_UNITS);
  const { errors, submitting, message, result, submitted, onSubmit } = useSubmit(viewingSchema, '/api/viewings', BOOLEANS);
  const today = useMemo(() => localDateString(), []);
  const max = useMemo(() => addDays(today, 180), [today]);
  const defaultDate = useMemo(() => addDays(today, 2), [today]);

  if (submitted) {
    const date = new Date(`${submitted.date}T00:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    return (
      <SuccessPanel title="Viewing requested." reference={result?.reference}>
        <p>
          {submitted.viewingType === 'video' ? 'Video call' : 'In-person viewing'} on <span className="text-ivory">{date}</span> at{' '}
          <span className="text-ivory">{submitted.time}</span>
          {submitted.unitId ? (
            <>
              {' '}
              for <span className="text-ivory">Residence {submitted.unitId}</span>
            </>
          ) : null}
          .
        </p>
        <p>{result?.message}</p>
        <a
          href={icsFor(submitted, result?.reference)}
          download={`AUREL-viewing-${submitted.date}.ics`}
          className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne hover:text-champagne-soft"
        >
          <CalendarPlus size={15} strokeWidth={1.5} /> Add tentative event to calendar
        </a>
      </SuccessPanel>
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} className="relative space-y-6">
      <Honeypot />
      <ChoiceGroup
        name="viewingType"
        label="Viewing type"
        required
        defaultValue="in-person"
        columns={2}
        options={[
          { value: 'in-person', label: 'At the sales gallery' },
          { value: 'video', label: 'Live video call' },
        ]}
        error={errors.viewingType}
      />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <TextField name="date" label="Preferred date" type="date" min={today} max={max} defaultValue={defaultDate} required error={errors.date} />
        <SelectField
          name="guests"
          label="Guests"
          defaultValue="2"
          options={[1, 2, 3, 4, 5, 6].map((g) => ({ value: String(g), label: `${g} ${g === 1 ? 'guest' : 'guests'}` }))}
          error={errors.guests}
        />
      </div>
      <ChoiceGroup
        name="time"
        label="Preferred time"
        required
        defaultValue="11:30"
        columns={3}
        options={TIME_SLOTS.map((t) => ({ value: t, label: t }))}
        error={errors.time}
      />
      <SelectField
        name="unitId"
        label="Residence to view"
        defaultValue={unitId ?? ''}
        placeholder="Suggest residences for me"
        options={unitOptions(units, (u) => u.availability !== 'sold' || u.unitId === unitId)}
        error={errors.unitId}
      />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <TextField name="name" label="Full name" autoComplete="name" required error={errors.name} />
        <TextField name="email" label="Email" type="email" autoComplete="email" inputMode="email" required error={errors.email} />
        <TextField name="phone" label="Phone" type="tel" autoComplete="tel" inputMode="tel" required placeholder="+1 555 010 2030" error={errors.phone} className="sm:col-span-2" />
      </div>
      <TextAreaField name="message" label="Anything we should prepare?" rows={3} error={errors.message} />
      <CheckboxField name="consent" label={<ConsentLabel />} error={errors.consent} />
      <FormMessage message={message} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[12px] text-ivory/45">We confirm every appointment personally by email.</p>
        <SubmitButton submitting={submitting}>Request Viewing</SubmitButton>
      </div>
    </form>
  );
}
