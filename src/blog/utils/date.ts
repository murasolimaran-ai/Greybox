// Fixed locale and time zone so server and browser render the same text.
const day = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});
const dayTime = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

export const formatDate = (iso: string | null) => (iso ? day.format(new Date(iso)) : "—");
export const formatDateTime = (iso: string | null) => (iso ? dayTime.format(new Date(iso)) : "—");
