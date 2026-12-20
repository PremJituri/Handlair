import { describe, expect, it } from "vitest";
import { isFreshPhoto, publicPhotoHeaders } from "@/lib/photo-cache";

const file = "00000000-0000-4000-8000-000000000001.jpg";
const request = (tag?: string) =>
  new Request("https://handlair.example/photo", tag ? { headers: { "If-None-Match": tag } } : {});

describe("public photo caching", () => {
  it("never lets a cached photo be reused without re-checking visibility", () => {
    const cache = publicPhotoHeaders(file)["Cache-Control"];
    expect(cache).toContain("no-cache");
    expect(cache).not.toContain("max-age");
    expect(cache).not.toContain("stale-while-revalidate");
  });
  it("treats only the matching photo as unchanged", () => {
    expect(isFreshPhoto(request(`"${file}"`), file)).toBe(true);
    expect(isFreshPhoto(request(`W/"${file}"`), file)).toBe(true);
    expect(isFreshPhoto(request('"other.jpg"'), file)).toBe(false);
    expect(isFreshPhoto(request(), file)).toBe(false);
  });
});
