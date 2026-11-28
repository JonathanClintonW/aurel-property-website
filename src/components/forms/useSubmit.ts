'use client';

import { useCallback, useState, type FormEvent } from 'react';
import type { z } from 'zod';
import { firstErrors, type FieldErrors } from '@/lib/forms/schemas';

export interface SubmitResponse {
  ok: boolean;
  reference?: string;
  status?: string;
  availability?: string;
  message?: string;
  fieldErrors?: FieldErrors;
}

function focusFirst(form: HTMLFormElement, errors: FieldErrors) {
  for (const el of Array.from(form.elements)) {
    const name = (el as HTMLInputElement).name;
    if (name && errors[name]) {
      (el as HTMLElement).focus({ preventScroll: false });
      return;
    }
  }
}

export function useSubmit<S extends z.ZodType>(schema: S, endpoint: string, booleans: string[] = []) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [result, setResult] = useState<SubmitResponse | null>(null);
  const [submitted, setSubmitted] = useState<z.output<S> | null>(null);

  const onSubmit = useCallback(
    async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (submitting) return;
      const form = e.currentTarget;
      const fd = new FormData(form);
      const values: Record<string, unknown> = {};
      for (const [k, v] of fd.entries()) values[k] = typeof v === 'string' ? v : '';
      for (const b of booleans) values[b] = fd.get(b) === 'on';
      const parsed = schema.safeParse(values);
      if (!parsed.success) {
        const errs = firstErrors(parsed.error);
        setErrors(errs);
        setMessage('Please check the highlighted fields.');
        focusFirst(form, errs);
        return;
      }
      setErrors({});
      setMessage(null);
      setSubmitting(true);
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(parsed.data),
        });
        const json = (await res.json().catch(() => null)) as SubmitResponse | null;
        setResult(json);
        if (res.ok && json?.ok) {
          setSubmitted(parsed.data);
          return;
        }
        if (json?.fieldErrors) {
          setErrors(json.fieldErrors);
          focusFirst(form, json.fieldErrors);
        }
        setMessage(json?.message ?? 'Something went wrong. Please try again.');
      } catch {
        setMessage('We could not reach the sales server. Please check your connection and try again.');
      } finally {
        setSubmitting(false);
      }
    },
    [booleans, endpoint, schema, submitting],
  );

  const reset = useCallback(() => {
    setErrors({});
    setMessage(null);
    setResult(null);
    setSubmitted(null);
  }, []);

  return { errors, submitting, message, result, submitted, success: submitted !== null, onSubmit, reset };
}
