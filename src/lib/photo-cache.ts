/** Withdrawn photos must stop at once: every reuse of a cached copy is
 * revalidated, and the route answers 304 only after re-checking visibility. */
export function photoEtag(filename: string) {
  return `"${filename}"`;
}
export function publicPhotoHeaders(filename: string) {
  return {
    "Cache-Control": "public, no-cache, must-revalidate",
    ETag: photoEtag(filename),
    "X-Content-Type-Options": "nosniff",
  };
}
export function isFreshPhoto(request: Request, filename: string) {
  const sent = request.headers.get("if-none-match");
  if (!sent) return false;
  return sent.split(",").some((tag) => tag.trim().replace(/^W\//, "") === photoEtag(filename));
}
