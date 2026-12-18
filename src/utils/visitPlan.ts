import { z } from 'zod';

/**
 * Plan your visit. There is no backend for visit plans, so the form never pretends to "submit":
 * it writes a message the visitor sends themselves by WhatsApp (when the church number is set) or
 * email. Nothing is stored or sent by the site.
 */
export const visitSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name'),
  phone: z.string().trim().regex(/^\+?[\d\s()-]{7,20}$/, 'Enter a phone number we can reach you on'),
  from: z.enum(['jos', 'outside'], { message: 'Choose where you’re coming from' }),
  area: z.string().trim().min(2, 'Tell us your area, or your city and pickup point'),
  service: z.string().min(1, 'Choose a service'),
  transport: z.enum(['yes', 'no'], { message: 'Choose yes or no' }),
  message: z.string().trim().max(1000, 'Keep it under 1,000 characters').optional(),
});
export type VisitForm = z.infer<typeof visitSchema>;

export function visitMessage(v: VisitForm): string {
  const lines = [
    'Hello Global Flame Ministry, I’m planning to visit.',
    '',
    `Name: ${v.fullName.trim()}`,
    `Phone: ${v.phone.trim()}`,
    `Coming from: ${v.from === 'jos' ? 'Inside Jos' : 'Outside Jos'} (${v.area.trim()})`,
    `Service: ${v.service}`,
    `${v.from === 'jos' ? 'Pickup within Jos' : 'Ministry bus transport'}: ${v.transport === 'yes' ? 'Yes, please' : 'No, thank you'}`,
  ];
  if (v.message?.trim()) lines.push('', v.message.trim());
  return lines.join('\n');
}

/** wa.me link when WhatsApp is configured, else a mailto: link. */
export function visitLink(v: VisitForm, contact: { whatsappHref: string | null; email: string }): string {
  const text = visitMessage(v);
  if (contact.whatsappHref) return `${contact.whatsappHref}?text=${encodeURIComponent(text)}`;
  return `mailto:${contact.email}?subject=${encodeURIComponent(`Planning a visit: ${v.fullName.trim()}`)}&body=${encodeURIComponent(text)}`;
}
