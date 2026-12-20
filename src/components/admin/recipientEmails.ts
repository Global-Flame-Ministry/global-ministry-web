// Helpers for the custom-email address box (RecipientPicker).

/** Addresses in the box: split on commas, semicolons or new lines; blanks dropped. */
export const splitEmails = (text: string | undefined | null): string[] =>
  (text ?? '').split(/[,;\n\r]+/).map((e) => e.trim()).filter(Boolean);

export const emailKey = (email: string) => email.trim().toLowerCase();

/** The box text with these addresses added (duplicates skipped, typed ones kept). */
export const addEmails = (text: string | undefined, emails: string[]): string => {
  const current = splitEmails(text);
  const seen = new Set(current.map(emailKey));
  const added = emails.filter((e) => !seen.has(emailKey(e)) && seen.add(emailKey(e)));
  return [...current, ...added].join(', ');
};

/** The box text without these addresses. */
export const removeEmails = (text: string | undefined, emails: string[]): string => {
  const drop = new Set(emails.map(emailKey));
  return splitEmails(text).filter((e) => !drop.has(emailKey(e))).join(', ');
};
