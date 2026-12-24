# Lostory assessment submission

**Candidate:** Bhavya Chauhan

**Role:** Software Developer Intern

**Company:** Frigga Cloud Labs
**Project:** [Lostory](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform)

Lostory is a MERN community lost and found application. People publish lost or found reports with photos, search open reports, inspect explained match suggestions, submit private ownership evidence, and confirm recovery. Profiles, follows, a community feed, notifications and a personal dashboard support the workflow.

The React/Vite client calls an Express REST API. Zod validates requests, Mongoose models store users, reports, claims, connections and notifications, and MongoDB replica-set transactions keep multi-document claim transitions consistent. See the [architecture](architecture.md), [API reference](api-reference.md), and [README setup instructions](../README.md#getting-started).

The [four-minute demo script](demo-script.md) runs locally using synthetic accounts; no hosted demo has been verified. [Release screenshots](assets/final-release/01-landing-desktop.png) and the [acceptance report](final-product-acceptance.md) show the integrated application. On 2026-12-25 (at `508ae07`, source identical to `main`) the backend passed 110 tests with one Linux-only skip, the frontend 33, the production build and smoke test 6/6, the Chrome workflow 13/13 and the axe audit with no violations; see [testing](testing.md).

The scoring engine combines category (25%), text (30%), location (20%), date (15%) and color (10%). Scores are suggestions, not ownership proof. Private evidence is visible only to claim participants; approvals and recovery use transactions and conditional updates. Limits include local photo storage requiring a persistent production volume, lexical matching, text-only evidence, and no verified public deployment. See [compliance status](assessment-compliance.md) and [Code0 usage](../CODE0_USAGE.md); The Code0 requirement was not completed.

**Release:** merged into `main` on 2026-12-25 (PR #7 `29debf6`, PR #20 `be32366`); CI is green on `main`. No hosted deployment exists.

The submission email text is kept in the author's own draft; see the [README](../README.md) for the project summary, setup and evidence. It is not sent from this repository.
