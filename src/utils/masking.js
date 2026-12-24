/**
 * Mask a mobile number as `91 xxxx xxxx <last 2 digits>`.
 * Extracts digits, normalizes to last 10 national digits, and masks the first 8.
 */
export function maskMobile(phone) {
  if (!phone) return "—";
  const digits = String(phone).replace(/\D/g, "");
  if (!digits) return "—";
  const national =
    digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits.slice(-10);
  const last2 = national.slice(-2);
  return `91 xxxx xxxx ${last2}`;
}

/**
 * Mask a PAN number as `xxx xxx <last 3 chars>`.
 */
export function maskPan(pan) {
  if (!pan) return "—";
  const cleaned = String(pan).trim().toUpperCase();
  if (!cleaned) return "—";
  const last3 = cleaned.slice(-3);
  return `xxx xxx ${last3}`;
}

/**
 * Mask a GSTIN as `XXXX XXXX XXX <last 3 chars>`, or `N/A` if missing.
 */
export function maskGstin(gstin) {
  if (!gstin) return "N/A";
  const cleaned = String(gstin).trim().toUpperCase();
  if (!cleaned || cleaned === "N/A") return "N/A";
  const last3 = cleaned.slice(-3);
  return `XXXX XXXX XXX ${last3}`;
}

/**
 * Mask an Aadhaar number as `XXXX XXXX XXXX` (or `XXXX XXXX <last 4>` if requested; spec specifies `XXXX XXXX XXXX`).
 */
export function maskAadhaar(aadhaar) {
  if (!aadhaar) return "—";
  const digits = String(aadhaar).replace(/\D/g, "");
  if (!digits) return "—";
  return "XXXX XXXX XXXX";
}
