# Screenshot provenance

`01`, `04`, `05`, `07`, `12` and `13` were copied unchanged from Gemini's Playwright captures on 11 December 2026. They show the running application with synthetic QA data. The original `08-ownership-claim.png` was reviewed but excluded because it showed private claim evidence. Other original captures with signed-in account or claim context were not needed for the public README.

`20` through `24` were captured from the integrated application running against the isolated synthetic demo database. The dashboard counts are actual database results from demo records, including disposable QA records. Item photos are the generated assets documented in `demo/README.md`. No screenshot was fabricated or retouched.

`30` to `33` are before/after pairs from the comprehensive overhaul (`feat/comprehensive-overhaul`). They were taken with `qa/screens.mjs` against the synthetic demo database. The "before" shots were taken before any client change, so the UI is the `feat/integration` baseline (c7d93b0). The server had already received the overhaul's backend-only fixes, which do not affect these screens. The "after" shots come from a production build (`NODE_ENV=production`, same origin, helmet CSP) after the fixes.

- `30`/`31` show the report detail page at 390 px. Before, the item's title, status and location card sat below the whole matches panel. After, it follows the photo.
- `32`/`33` show the browse page at 1440 px. Before, report photos rendered in square frames because `aspect-ratio` grew to fit the image. After, they use the intended 16:10 frames. `32` is a viewport capture and `33` is full-page.

No claim evidence is visible in any of them, and none was retouched.
