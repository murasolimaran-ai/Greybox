/** The last page before Contact, so an enquiry shows what the visitor was looking at. */
let lastPage = "";

export function rememberPage(path: string) {
  if (path !== "/contact") lastPage = path;
}

export const enquirySource = (path: string) =>
  path === "/contact" ? lastPage || "/contact" : path;
