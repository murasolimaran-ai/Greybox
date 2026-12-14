export type EnquiryFields = { name: string; phone: string; email: string; message: string };
export type EnquiryErrors = Partial<Record<keyof EnquiryFields | "contact", string>>;

export const LIMITS = { name: 80, phone: 20, email: 200, message: 3000 } as const;

const EMAIL =
  /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/;

/**
 * One form for every number: +919876543210. Indian mobile numbers may be typed with or without
 * +91 or 0; numbers from other countries need their + and country code. "" when it is not valid.
 */
export function cleanPhone(typed: string): string {
  const phone = typed.trim().replace(/[\s().-]/g, "");
  const indian = /^(?:\+?91|0)?([6-9]\d{9})$/.exec(phone);
  if (indian) return `+91${indian[1]}`;
  return /^\+(?!91|0)\d{8,15}$/.test(phone) ? phone : "";
}

/**
 * Used by the form and again by the server. Name and description are needed,
 * and at least one way to reply: a mobile number or an email address.
 */
export function checkEnquiry(input: EnquiryFields): {
  fields: EnquiryFields;
  errors: EnquiryErrors;
  ok: boolean;
} {
  const typedPhone = input.phone.trim();
  const fields: EnquiryFields = {
    name: input.name.trim().replace(/\s+/g, " "),
    phone: cleanPhone(typedPhone),
    email: input.email.trim().toLowerCase(),
    message: input.message.trim(),
  };
  const errors: EnquiryErrors = {};
  if (!fields.name) errors.name = "Enter your name";
  if (!typedPhone && !fields.email) {
    errors.contact = "Enter a mobile number or an email address, so we can reply";
  }
  if (typedPhone && !fields.phone) {
    errors.phone = "Check the number. Example: 98765 43210";
  }
  if (fields.email && !EMAIL.test(fields.email)) {
    errors.email = "Check the address. Example: name@gmail.com";
  }
  if (!fields.message) errors.message = "Tell us in a line or two what you need";
  for (const key of ["name", "email", "message"] as const) {
    if (fields[key].length > LIMITS[key]) errors[key] = `Use at most ${LIMITS[key]} characters`;
  }
  return { fields, errors, ok: Object.keys(errors).length === 0 };
}
