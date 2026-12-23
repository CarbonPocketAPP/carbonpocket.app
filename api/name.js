export function sanitizeName(value) {
  const name = String(value ?? '')
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001f\u007f-\u009f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60)
    .trim();

  return name || 'Anonymous';
}

/**
 * A name for an email body. Buyers type names freely and choose who gets the
 * email, so break anything a mail app would turn into a link ("evil.com",
 * "https://...") or an address.
 */
export function emailSafeName(value) {
  const name = sanitizeName(value)
    .replace(/[/\\@:]+/g, ' ')
    .replace(/\.(?=\S)/g, '. ')
    .replace(/\s+/g, ' ')
    .trim();
  return name && name !== 'Anonymous' ? name : '';
}
