import { expect, test } from "vitest";

import { checkEnquiry, cleanPhone } from "@/enquiry/validate";

const base = { name: "Priya", phone: "", email: "", message: "A website for my shop" };

test("a mobile number alone is enough", () => {
  const { ok, fields } = checkEnquiry({ ...base, phone: "98765 43210" });
  expect(ok).toBe(true);
  expect(fields.phone).toBe("+919876543210");
});

test("an email address alone is enough", () => {
  const { ok, fields } = checkEnquiry({ ...base, email: " Priya@Gmail.com " });
  expect(ok).toBe(true);
  expect(fields.email).toBe("priya@gmail.com");
});

test("both together are fine", () => {
  expect(checkEnquiry({ ...base, phone: "9876543210", email: "a@b.in" }).ok).toBe(true);
});

test("one of the two is needed", () => {
  const { ok, errors } = checkEnquiry(base);
  expect(ok).toBe(false);
  expect(errors.contact).toBeTruthy();
});

test("the usual ways to type an Indian mobile number give the same result", () => {
  for (const typed of ["9876543210", "+91 98765-43210", "919876543210", "09876543210"]) {
    expect(cleanPhone(typed)).toBe("+919876543210");
  }
});

test("numbers from other countries need their country code", () => {
  expect(cleanPhone("+971 50 123 4567")).toBe("+971501234567");
  expect(cleanPhone("501234567")).toBe("");
});

test("wrong mobile numbers are refused", () => {
  for (const typed of ["12345678", "1234567890", "98765", "+9112345", "98765432101", "phone"]) {
    expect(checkEnquiry({ ...base, phone: typed }).errors.phone, typed).toBeTruthy();
  }
});

test("wrong email addresses are refused", () => {
  for (const typed of ["a", "a@b", "a@b..com", "a b@c.com", ".a@b.com", "a@b.c", "a@-b.com"]) {
    expect(checkEnquiry({ ...base, email: typed }).errors.email, typed).toBeTruthy();
  }
});

test("a wrong value is refused even when the other one is right", () => {
  expect(checkEnquiry({ ...base, phone: "12345", email: "a@b.in" }).ok).toBe(false);
  expect(checkEnquiry({ ...base, phone: "9876543210", email: "a@b" }).ok).toBe(false);
});

test("name and description are needed, and spaces do not count", () => {
  const { errors } = checkEnquiry({ name: "  ", phone: "9876543210", email: "", message: " \n" });
  expect(errors.name).toBeTruthy();
  expect(errors.message).toBeTruthy();
});

test("too long text is refused", () => {
  const { errors } = checkEnquiry({ ...base, phone: "9876543210", message: "x".repeat(3001) });
  expect(errors.message).toContain("3000");
});
