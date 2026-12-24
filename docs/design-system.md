# Lostory V2 — Design System & Visual Direction Specification

**Target Architecture:** React + Tailwind CSS v4 (`@theme` tokens in `client/src/styles/index.css`)  
**Brand Source of Truth:** Official Lostory Mark (`branding/lostory-logo.png`, `client/public/lostory-logo.png`)  
**Design Posture:** Calm, civic-trust editorial clarity—structured neutral surfaces grounded in deep plum/violet/blue brand accents, crisp hairlines (`1px`), restrained border radius (`8px–12px`), and purposeful hierarchy.  
**Explicit Anti-Patterns Forbidden:** Full-bleed gradient cards, frosted glassmorphism overlays, pill-shaped `rounded-full` UI containers, bounce/pulse novelty animations, artificial metric counters, and decorative icon clutter.

---

## 1. Official Branding & Logo Rules

- **Artwork Integrity:** Preserve the exact official Lostory pin-magnifier-case emblem and wordmark unchanged. Never regenerate, re-draw, or substitute an alternate SVG/AI mark.
- **One Clear Placement Per Screen Region:** Display the brand mark once in the top header (all views) and once compactly in the footer (optional or muted small mark on desktop). **Do not** render a third oversized raw logo box inside `LandingPage` hero panels or repeat it excessively on auth headers when space is tight.
- **Production Asset Sizing:** While preserving the master PNG in `branding/lostory-logo.png`, derive a lossless, tightly-cropped header/footer web export (e.g., cropped trim + WebP/optimized PNG fallback via `<picture>` targeting `< 40 kB` instead of the current `1.05 MiB` `1536×1024` uncropped PNG) with explicit `width` and `height` HTML attributes to eliminate decode cost and maintain `CLS ≈ 0`.

---

## 2. Proposed Design Tokens (`@theme` & Semantic CSS Variables)

Keep existing `@theme` color identifiers compatible while adding missing typography, spacing, focus, and semantic status tokens:

```css
@theme {
  /* Typography */
  --font-sans: "Plus Jakarta Sans", "Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;

  /* Official Brand Palette (Logo-Anchored) */
  --color-brand-plum: #371c67;
  --color-brand-violet: #6947c4;
  --color-brand-violet-deep: #5535ad;
  --color-brand-violet-glow: #8d50c5;
  --color-brand-periwinkle: #7c6bdd;
  --color-brand-blue: #3862d3;
  --color-brand-blue-deep: #2c4fb5;
  --color-brand-sky: #5386e4;

  /* Neutral Canvas & Surfaces */
  --color-canvas: #f8f9fc;
  --color-surface: #ffffff;
  --color-surface-subtle: #f1f3f9;
  --color-surface-tint: #f4f5ff;

  /* Text Hierarchy (WCAG AA/AAA verified on white & canvas) */
  --color-ink: #161421;
  --color-ink-secondary: #474a5e;
  --color-ink-muted: #5a5e75;

  /* Borders & Dividers */
  --color-border-hairline: #e3e6f0;
  --color-border-strong: #c8cde0;

  /* Semantic Status (All >= 4.5:1 paired text/surface) */
  --color-status-lost-bg: #fff1f2;
  --color-status-lost-border: #fecdd3;
  --color-status-lost-fg: #9f1239;

  --color-status-found-bg: #ecfdf5;
  --color-status-found-border: #a7f3d0;
  --color-status-found-fg: #065f46;

  --color-status-open-bg: #eef2ff;
  --color-status-open-border: #c7d2fe;
  --color-status-open-fg: #371c67;

  --color-status-pending-bg: #fffbeb;
  --color-status-pending-border: #fde68a;
  --color-status-pending-fg: #78350f;

  --color-status-neutral-bg: #f1f5f9;
  --color-status-neutral-border: #cbd5e1;
  --color-status-neutral-fg: #334155;

  /* Radii & Motion */
  --radius-control: 0.5rem;   /* 8px — buttons, inputs, badges */
  --radius-card: 0.75rem;     /* 12px — content cards, dialogs */
  --transition-fast: 150ms cubic-bezier(0.2, 0, 0, 1);
}
```

### Colour Contrast Guardrails
- **Accessible White-Text Fills:** Only `--color-brand-violet` (`#6947C4`, `6.37:1`), `--color-brand-violet-deep` (`#5535AD`), `--color-brand-plum` (`#371C67`, `13.78:1`), `--color-brand-blue` (`#3862D3`, `5.45:1`), `--color-brand-blue-deep` (`#2C4FB5`), `emerald-700`, and `rose-700` may receive `#FFFFFF` foreground text.
- **Forbidden Button Fills for White Text:** Never place white text on `--color-brand-periwinkle` (`#7C6BDD`), `--color-brand-violet-glow` (`#8D50C5`), or `--color-brand-sky` (`#5386E4`); reserve those tokens strictly for non-text borders, hover outlines, dot markers, and subtle accents paired with `--color-ink` or `--color-brand-plum`.

---

## 3. Typography & Heading Hierarchy

| Role | Size / Line Height | Weight | Colour Token | Rule |
| --- | --- | --- | --- | --- |
| Hero / Landing H1 | `30px–44px` / `1.12` | `700` | `--color-ink` | Tracking `-0.02em`; max width `20ch–28ch`. |
| Page H1 | `24px–30px` / `1.2` | `700` | `--color-ink` | Exactly one `<h1>` per page. |
| Section H2 | `18px–22px` / `1.3` | `600–700` | `--color-ink` | **Mandatory on card-list pages** (use visible section heading or `sr-only` `<h2>` above `<h3>` cards so heading order never skips `h1 -> h3`). |
| Card Title H3 | `16px` / `1.35` | `600` | `--color-ink` | Max 2 lines (`line-clamp-2`) on dense grids; crisp hover transition to `--color-brand-violet`. |
| Body / Description | `14px–15px` / `1.55` | `400` | `--color-ink-secondary` | Max measure `65ch` on detail prose blocks. |
| Label / Control Text | `13px–14px` / `1.4` | `500–600` | `--color-ink` / `--color-ink-secondary` | Labels remain above controls, never floating/placeholder-only. |
| Metadata / Timestamp | `12px` / `1.4` | `400–500` | `--color-ink-muted` | Apply `font-variant-numeric: tabular-nums` for dates, scores (`96%`), and character counts. |

---

## 4. Spacing, Surface Elevation & Grid System

- **Base Unit:** `4px` (`0.25rem`). Enforce rhythm: `8px` (`gap-2`) within compact chips/meta, `12px–16px` (`gap-3`/`gap-4`) inside cards and form groups, `20px–24px` (`p-5`/`p-6`) internal card padding, `32px–48px` (`py-8`/`py-12`) section spacing.
- **Containers:**
  - App shell max-width: `1152px` (`max-w-6xl`), `px-4 sm:px-6`.
  - Editorial / detail views: `1024px` (`max-w-5xl`).
  - Narrow task flows (Login, Register, Report Form, Claims Review, Notifications): `768px–896px` (`max-w-3xl` / `max-w-4xl`) with centered `max-w-md` auth cards.
- **Surface Hierarchy (Zero Shadow Sprawl):**
  - Layer 0: `--color-canvas` (`#F8F9FC`) application backdrop.
  - Layer 1: `--color-surface` (`#FFFFFF`) bordered by `1px solid var(--color-border-hairline)` (`shadow-none` default; hover shifts border to `--color-border-strong` or `--color-brand-periwinkle`).
  - Layer 2: `--color-surface-tint` (`#F4F5FF`) for trust callouts (private ownership lock notice, matching disclaimer) and `--color-surface-subtle` (`#F1F3F9`) for photo stage / nested breakdowns.
  - Layer 3 (Modals only): `--color-surface` + `shadow-lg` + `bg-slate-950/50` backdrop.
- **Responsive Breakpoints (`320` – `1920` px):**
  - Mobile (`320px–639px`): Single column; `16px` horizontal viewport gutters (`px-4`); minimum interactive target height `44px`.
  - Small Tablet (`640px–767px`, `sm`): 2-column report/card grid; inline action alignment.
  - Tablet (`768px–1023px`, `md`): Show streamlined primary horizontal navigation bar (`Browse`, `Following`, `Dashboard`, `My reports`, `Claims` or overflow cleanly) instead of forcing tablet users into a hamburger drawer; single-line `flex-nowrap` footer links (`shrink-0`).
  - Desktop (`1024px+`, `lg` / `xl` / `2xl`): Full nav bar, 3-column discovery grids, `12`-column detail layout (`lg:col-span-7` media/story/matches + `lg:col-span-5` sticky summary/CTA rail on desktop).

---

## 5. Component Specifications

### 5.1 Navigation (`Navbar` & `Footer`)
- **Strict Route Highlighting:** `NavLink to="/reports"` uses `end` (plus active state ONLY on `/reports` and public browse detail contexts unless user navigated from `My reports` / `Claims`, and NEVER active on `/reports/new`, `/reports/:id/edit`, or `/reports/:id/claims`). Highlight **My reports** when inside `/reports/:id/edit` and **Claims** when inside `/reports/:id/claims`.
- **Single Primary CTA Rule:** Keep header `+ Report item` on desktop/tablet (`md+`), and avoid stacking an identical `+ Report item` violet CTA immediately underneath inside `/reports` or `/dashboard` when the action already sits `64px` above—use contextual secondary actions (`+ Report lost`, `+ Report found` only on Landing/Dashboard where type disambiguation helps).
- **Header Touch Targets (`>= 44×44` px):** Bell link, Sign-out button, and mobile menu button must enforce `min-h-11 min-w-11` (`44×44 px`) with centered icons.
- **Tablet & Footer:** Footer links (`whitespace-nowrap shrink-0`) stay on a single line at `>= 768px`.

### 5.2 Buttons & Interactive Links
- **Touch Target Floor:** All standalone `<button>`, `<Link>` CTA buttons, filter tabs/chips, and icon controls render at `min-h-11` (`44px`) on mobile viewports (`< 768px`) and `min-h-9`–`min-h-10` on pointer-precision desktop layouts where space-constrained.
- **Inline Text Actions (`View all →`, `Open →`, `Inspect report →`, `Review claims →`):** Pad inline clickable area (`inline-flex min-h-9 sm:min-h-8 items-center py-1.5` or promote card primary action to subtle surface link bar / stretched card pattern) so targets comfortably exceed WCAG 2.2 AA `24×24px` (and reach `44px` on mobile).
- **Button Variants:**
  1. **Primary (`bg-brand-violet hover:bg-brand-violet-deep text-white`):** Submit report, Submit private claim, Approve claim, Sign in, Primary CTA. One dominant primary button per card/panel.
  2. **Secondary Semantic (`bg-brand-blue hover:bg-brand-blue-deep text-white` or `bg-emerald-700 hover:bg-emerald-800 text-white`):** Report found item / Confirm recovery.
  3. **Neutral Outline (`border border-border-strong bg-surface hover:bg-surface-subtle text-ink`):** Cancel, Edit details, Browse open reports, Withdraw claim.
  4. **Destructive Outline / Fill (`border-rose-300 bg-rose-50 text-rose-900` or `bg-rose-700 text-white` inside modal confirmation):** Delete report, Reject claim.

### 5.3 Forms & Validation
- **Accessible Error & Hint Binding (`FormField` + Consumers):** Every `<input>`, `<select>`, and `<textarea>` rendered inside `<FormField>` must receive `aria-describedby` automatically listing existing `${id}-hint` and `${id}-error` IDs (`React.cloneElement` or explicit prop helper in `FormField`), ensuring both hints and inline error messages are announced by assistive tech.
- **No Unwired `aria-invalid`:** Whenever `error` is truthy, both `aria-invalid="true"` and `aria-describedby` referencing `${id}-error` must be present.
- **Unified Filtering Pattern (`/reports`):** On desktop, retain `Search keywords` + `City` + `Apply` at top; on `< 768px`, display Search input + active filter count summary (`Filters (2)`) button (`min-h-11`) that expands/collapses the secondary dropdowns (`Type`, `Category`, `Colour`, `Status`, `Sort`) so item cards appear **immediately above the fold**.
- **Edit Unified Save (`EditReportPage`):** Keep report field updates and photo management cohesive (`Manage photos` either uploads immediately on file selection / surfaces clear per-section feedback banner without discarding queued files when clicking `Save changes`, or warns/uploads queued photos alongside form save). Preserve Code0 boundaries inside `PhotoPicker.jsx` and `reportValidation.js`.

### 5.4 Report Cards & Detail Media
- **Report Card Anatomy:**
  - `16:10` image frame with smooth neutral placeholder background (`bg-surface-subtle`). Load initial above-the-fold batch (`index < 6`) with `loading="eager"` / `decoding="async"` so visible cards never screenshot or first-paint as blank grey boxes; remaining below-fold cards use `loading="lazy"`.
  - Top meta row: `[Lost / Found]` + `[Report Status]` on left; Category label muted on right.
  - Card title `<h3>` (under required `<h2>` section header), 2-line concise description (`line-clamp-2`), bottom footer row splitting `Area, City` + `Date` on left and colour dot + label on right (`border-t border-border-hairline pt-2.5`).
- **Detail Page Gallery & Hierarchy (`ReportDetailPage`):**
  - Mobile-first order (`flex flex-col` or CSS grid `order-*` classes):
    1. Header Summary (`h1` title, badges, location, date, colour, owner link) -> `order-1 lg:col-span-5 lg:col-start-8`
    2. Primary Photo & Item Details (`order-2 lg:col-span-7 lg:row-start-1`)
    3. Primary Action / Private Claim Submission / Manage Report (`order-3 lg:col-span-5 lg:col-start-8`)
    4. `Suggested matches` (`order-4 lg:col-span-7`)
  - Replace harsh `bg-slate-950/5` letterbox bars on `aspect-[16/10]` with clean `bg-surface-subtle` framing + subtle border, plus optional click-to-zoom modal lightbox (accessible via button + Escape) for high-detail ownership inspection.

### 5.5 Status Badges & Match Explanations
- **Single-Context Badge Rule:** Never render two near-identical status words next to each other (`[Approved] [Claim approved]`). Inside `ClaimCard`, prioritise `ClaimStatusBadge` as primary state badge and express the parent report state compactly in metadata (`Report: Claim approved`) only when viewing `/claims` (claimant list), omitting redundant report title & self-user line when inside `/reports/:id/claims`.
- **Matches-to-Claim Bridge:** Include a direct primary action link/button inside `MatchesPanel` for open found candidates (`Claim this match →` linking `/reports/${matched.id}?lostReportId=${report.id}` when viewing your own lost report), pre-selecting the linked lost report in `ClaimSubmissionCard`. Retain the mandatory `--color-brand-plum` disclaimer (`"Similarity is a suggestion, not proof of ownership."`) on all match blocks.

### 5.6 Dialogs (`ConfirmDialog`)
- **Mandatory Modal Semantics:**
  - `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `aria-describedby` (when description present).
  - Trap `Tab` and `Shift+Tab` cyclically across focusable controls inside the dialog (`[X]` close, optional `<textarea>`, `Cancel`, primary confirm button).
  - Lock `document.body.style.overflow = 'hidden'` while open; restore prior focus cleanly on close/`Escape`.
  - Close icon button uses `min-h-11 min-w-11` (`44×44 px`) touch target or generous hit slop on mobile.

### 5.7 Empty, Loading, Error & Feedback States
- **Loading States:** Replace isolated `animate-spin` text placeholders (`LoadingState`) on primary grids with fixed-geometry structural skeletons (`animate-pulse` disabled under `prefers-reduced-motion`) mirroring `ReportCard` / `ClaimCard` proportions (`CLS = 0`).
- **Reduced Motion (Global CSS Mandatory):**
  ```css
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }
  ```
- **Error & Unavailable States:** Keep `ErrorBanner` retry buttons `>= 40px` tall and `UnavailableNotice` honest for parallel/unimplemented endpoints—never display synthetic counts or mock records.
- **Dashboard Presentation:** Replace all-zero flat KPI rows for new users with an **Actionable Overview Strip** emphasizing `Active lost/found items` + `Matches to check` + `Pending claim actions` + `Unread alerts`, pairing each recent report row in `Your recent reports` with a quick shortcut to view matches or review claims directly.
