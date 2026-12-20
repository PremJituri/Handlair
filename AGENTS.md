<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep shared public-site chrome in `SiteShell` and business catalog content in `src/data/handlair.ts` so every route stays visually and factually consistent.

- Keep mineral glass in shared semantic CSS utilities with non-interactive overlays and opaque fallbacks; preserve positioning and dimensions, and let Lightning CSS generate vendor prefixes so published Chrome retains the standard filter.

- Extend opening page patterns behind the unchanged header using the shared header-slot offset and equal compensating inner top spacing to preserve content positions.
- Keep Products-only taxonomy and image associations in `src/data/product-catalogue.ts`, derived from shared business/photo records; shared installation photos remain required after standalone Gallery removal so product viewers and legacy product URLs stay intact.
- Keep `site-container` filling its parent up to `--site-content-width` so admin and public pages share one aligned column; size the floating header with width utilities rather than side margins so it cannot overflow the viewport; size the desktop home hero against available viewport height so shorter laptops retain visible recovery actions and complete equipment imagery.
- Keep slideshow playback isolated in `HeroSlideshow`, public reads in a cached route query, and static assets as an offline fallback; decode before playback and skip timers for single photos and reduced motion.
- Catalogue CMS uses Cloud PostgreSQL and private image storage, not persistent local files or native Sharp, because the published runtime has no durable disk or native binaries.
- CMS authentication uses bcrypt-verified configured admin credentials and encrypted HttpOnly sessions; every admin server operation revalidates the account, and no browser-controlled role grants access.
- HTTPS admin sessions use Secure, SameSite=None, partitioned cookies for embedded previews, with server-function CSRF middleware retained; local HTTP uses Strict cookies.
- Public Products reads use a server publishable client and published-row policies with static fallback only on service failure; keep static business records for unrelated pages and legacy fallback.
- Uploaded images are resized in-browser, then decoded and JPEG re-encoded server-side with strict dimension and byte limits; only published product photos are served publicly.
- Existing product slugs are immutable in the CMS to preserve legacy links; drafts and legacy-only records remain independently managed.
- Hero management shares validated image optimization and private storage with the CMS; serialize append/reorder/delete through database locks and deny mutation RPCs to public roles so concurrent edits cannot empty the slideshow. Retain removed private files to avoid breaking concurrent or shared photo references; public serving requires an active slide.
- Database tooling packages (drizzle-orm, postgres) are required by migrations even though app code never imports them; do not remove them as unused.
- Keep semantic lint checks on generated integration files while excluding their externally managed formatting; never manually reformat generated clients or types.
- Substitute optimized immutable static photos through the image-rendition lookup without changing CMS rows or original assets; unknown uploaded URLs pass through so admin edits and prior deployments remain intact.
- Let TanStack Query own catalogue and product freshness with router preload stale time zero; invalidate both active and preloaded entries after CMS mutations so route caches cannot mask edits.
- Start protected admin query prefetch alongside the route guard, share tab queries, and memoize account verification only per Request; client route identity never authorizes server operations.
- Render homepage range images directly from featured query data; keep static defaults in the server fallback so CMS primary photos are never overridden by presentation code.
- Reuse `product_images.alt_text` for editable photo display names; save names independently of the product form and refresh admin/public catalogue queries after each rename.
- Key attempt limits only by the edge-stamped visitor address (never forwarding headers or submitted usernames) and keep public-form limits in their own table; serve CMS photos with revalidate-always caching so withdrawal takes effect at once.
- Send enquiry notifications from a dedicated server-only module after the row is saved, as a best-effort step that can never change the form result; keep recipients and the daily cap server-side so the browser cannot influence either.
