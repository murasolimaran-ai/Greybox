import mediaCss from "@/admin/media/media.css?url";
import adminCss from "@/admin/styles/admin.css?url";

/** Head and headers shared by every admin page: never indexed or cached. */
export const adminHead = () => ({
  meta: [{ title: "GreyBox Admin" }, { name: "robots", content: "noindex,nofollow" }],
  links: [
    { rel: "stylesheet", href: adminCss },
    { rel: "stylesheet", href: mediaCss },
    {
      rel: "stylesheet",
      href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap",
    },
  ],
});

export const adminHeaders = () => ({
  "cache-control": "private, no-store",
  "x-robots-tag": "noindex, nofollow",
  "x-frame-options": "DENY",
});
