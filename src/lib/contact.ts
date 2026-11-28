export const CONTACT = {
  email: process.env.NEXT_PUBLIC_SALES_EMAIL?.trim() ?? '',
  phone: process.env.NEXT_PUBLIC_SALES_PHONE?.trim() ?? '',
  whatsapp: (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '').replace(/[^\d]/g, ''),
};

export function hasContactChannels(): boolean {
  return Boolean(CONTACT.email || CONTACT.phone || CONTACT.whatsapp);
}

export function whatsappLink(text: string): string {
  return `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(text)}`;
}

export function mailtoLink(subject: string, body = ''): string {
  return `mailto:${CONTACT.email}?subject=${encodeURIComponent(subject)}${body ? `&body=${encodeURIComponent(body)}` : ''}`;
}

export function telLink(): string {
  return `tel:${CONTACT.phone.replace(/[^\d+]/g, '')}`;
}
