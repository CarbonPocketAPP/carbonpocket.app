/**
 * The receipt link travels in emails and browser history, so the page gets a
 * masked address (first letter of the name, full domain): enough for the buyer
 * to recognise it, not enough for anyone else to learn it.
 */
export function maskEmail(email) {
  if (typeof email !== 'string') return null;
  const value = email.trim();
  const at = value.lastIndexOf('@');
  if (at < 1 || at === value.length - 1) return null;
  return `${value[0]}***@${value.slice(at + 1)}`;
}
