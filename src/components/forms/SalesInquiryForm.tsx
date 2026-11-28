'use client';

import { useAurelStore } from '@/store/useAurelStore';
import { BUDGETS, BUDGET_LABEL, CONTACT_METHODS, CONTACT_METHOD_LABEL, INTERESTS, INTEREST_LABEL, inquirySchema } from '@/lib/forms/schemas';
import { ChoiceGroup, CheckboxField, FormMessage, Honeypot, SelectField, SubmitButton, SuccessPanel, TextAreaField, TextField } from './fields';
import { ConsentLabel, unitOptions } from './shared';
import { useSubmit } from './useSubmit';
import { NO_UNITS } from '@/store/useAurelStore';

const BOOLEANS = ['consent'];

export function SalesInquiryForm({
  unitId,
  defaultInterest = 'purchase',
  submitLabel = 'Send Inquiry',
}: {
  unitId?: string;
  defaultInterest?: (typeof INTERESTS)[number];
  submitLabel?: string;
}) {
  const units = useAurelStore((s) => s.inventory?.units ?? NO_UNITS);
  const { errors, submitting, message, result, success, onSubmit } = useSubmit(inquirySchema, '/api/inquiries', BOOLEANS);

  if (success) {
    return (
      <SuccessPanel title="Thank you." reference={result?.reference}>
        <p>{result?.message ?? 'A member of the AUREL sales team will be in touch within one business day.'}</p>
        <p className="text-ivory/50">Please keep your reference for any follow-up.</p>
      </SuccessPanel>
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} className="relative space-y-6">
      <Honeypot />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <TextField name="name" label="Full name" autoComplete="name" required error={errors.name} />
        <TextField name="email" label="Email" type="email" autoComplete="email" inputMode="email" required error={errors.email} />
        <TextField name="phone" label="Phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="+1 555 010 2030" error={errors.phone} />
        <SelectField name="budget" label="Budget" defaultValue="" placeholder="Prefer not to say" options={BUDGETS.map((v) => ({ value: v, label: BUDGET_LABEL[v] }))} error={errors.budget} />
        <SelectField
          name="interest"
          label="I am interested in"
          required
          defaultValue={defaultInterest}
          options={INTERESTS.map((v) => ({ value: v, label: INTEREST_LABEL[v] }))}
          error={errors.interest}
          className="sm:col-span-2"
        />
        <SelectField
          name="unitId"
          label="Residence"
          defaultValue={unitId ?? ''}
          placeholder="No specific residence"
          options={unitOptions(units)}
          error={errors.unitId}
          className="sm:col-span-2"
        />
      </div>
      <ChoiceGroup
        name="preferredContact"
        label="Preferred contact"
        required
        defaultValue="email"
        columns={3}
        options={CONTACT_METHODS.map((v) => ({ value: v, label: CONTACT_METHOD_LABEL[v] }))}
        error={errors.preferredContact}
      />
      <TextAreaField
        name="message"
        label="Message"
        required
        rows={4}
        placeholder={unitId ? `I would like to know more about Residence ${unitId}…` : 'Tell us what you are looking for…'}
        error={errors.message}
      />
      <CheckboxField name="consent" label={<ConsentLabel />} error={errors.consent} />
      <FormMessage message={message} />
      <SubmitButton submitting={submitting}>{submitLabel}</SubmitButton>
    </form>
  );
}
