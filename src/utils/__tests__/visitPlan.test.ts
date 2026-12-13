import { describe, expect, it } from 'vitest';
import { visitLink, visitMessage, visitSchema, type VisitForm } from '../visitPlan';

const ok: VisitForm = { fullName: 'Amara Johnson', phone: '+234 800 000 0000', from: 'outside', area: 'Abuja, Area 11', service: 'Power Service (Tuesday, 3:00 PM)', transport: 'yes', message: '' };

describe('visit plan', () => {
  it('validates the required answers with plain-language messages', () => {
    const r = visitSchema.safeParse({ fullName: 'A', phone: 'x', area: '', service: '' });
    expect(r.success).toBe(false);
    const msgs = r.success ? [] : r.error.issues.map((i) => i.message);
    expect(msgs).toContain('Enter your full name');
    expect(msgs).toContain('Choose where you’re coming from');
    expect(msgs).toContain('Choose a service');
    expect(visitSchema.safeParse(ok).success).toBe(true);
  });

  it('writes a readable message for the church', () => {
    const m = visitMessage(ok);
    expect(m).toContain('Name: Amara Johnson');
    expect(m).toContain('Coming from: Outside Jos (Abuja, Area 11)');
    expect(m).toContain('Ministry bus transport: Yes, please');
  });

  it('opens WhatsApp when configured, otherwise email', () => {
    expect(visitLink(ok, { whatsappHref: 'https://wa.me/2348000000000', email: 'a@b.org' })).toMatch(/^https:\/\/wa\.me\/2348000000000\?text=Hello/);
    const mail = visitLink(ok, { whatsappHref: null, email: 'info@example.org' });
    expect(mail).toMatch(/^mailto:info@example\.org\?subject=Planning%20a%20visit/);
    expect(decodeURIComponent(mail)).toContain('Ministry bus transport: Yes, please');
  });
});
