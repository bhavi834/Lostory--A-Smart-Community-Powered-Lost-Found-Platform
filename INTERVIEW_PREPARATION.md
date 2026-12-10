# Interview Preparation

Practical notes on how Lostory works, so every design decision can be explained and defended.
Each section is added once the corresponding code exists.

## Architecture at a glance
- **Five layers** (from the official architecture reference): Presentation (React/Vite/Tailwind)
  → API communication (Axios, TanStack Query) → Backend application (Express, JWT, Zod) →
  Business logic (matching, claims, social) → Database (MongoDB/Mongoose/indexes).
- **Why separate `services/` from controllers?** Controllers translate HTTP into function calls.
  Services hold rules that involve several documents, such as approving a claim, which changes a
  claim, a report and a notification. This keeps those rules testable and out of route code.
- **Why compute matches on request instead of storing them?** Reports change: they get edited,
  closed or recovered. Stored matches would go stale and need cleanup jobs. The scoring is cheap
  because candidates are first narrowed by an indexed query (opposite type, open, date window).

Questions to be ready for:
1. Walk through what happens when a user submits a lost report.
2. Why a cookie rather than `localStorage` for the JWT? What does `SameSite=Lax` protect against?
3. How do you prevent two finders' actions (or one finder clicking twice) from approving two claims?
4. How is claim evidence kept private?
5. How would you scale the matching engine to millions of reports?
