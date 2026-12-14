# Lostory assessment submission

**Candidate:** Bhavya Chauhan

**Role:** Software Developer Intern

**Company:** Frigga Cloud Labs
**Project:** [Lostory](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform)

Lostory is a MERN community lost and found application. People publish lost or found reports with photos, search open reports, inspect explained match suggestions, submit private ownership evidence, and confirm recovery. Profiles, follows, a community feed, notifications and a personal dashboard support the workflow.

The React/Vite client calls an Express REST API. Zod validates requests, Mongoose models store users, reports, claims, connections and notifications, and MongoDB replica-set transactions keep multi-document claim transitions consistent. See the [architecture](architecture.md), [API reference](api-reference.md), and [README setup instructions](../README.md#run-locally).

The [four-minute demo script](demo-script.md) runs locally using synthetic accounts; no hosted demo has been verified. [Release screenshots](assets/final-release/01-landing-desktop.png) and the [acceptance report](final-product-acceptance.md) show the integrated application. The last recorded browser run on `b4090a3` passed 13/13. A later local run passed 107 server tests with one Windows skip, 29 client tests, production build and smoke 6/6 after the logout fix. CI and browser tests must run on the final head; see [testing](testing.md).

The scoring engine combines category (25%), text (30%), location (20%), date (15%) and color (10%). Scores are suggestions, not ownership proof. Private evidence is visible only to claim participants; approvals and recovery use transactions and conditional updates. Limits include local photo storage requiring a persistent production volume, lexical matching, text-only evidence, and no verified public deployment. See [compliance status](assessment-compliance.md) and [Code0 usage](../CODE0_USAGE.md); Code0 personal verification and further genuine activities remain pending.

**Verified application commit:** `9abb04418ace854c7b53bc51a355d1486cbee6f0`. **CI:** [run 49288579986](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/actions/runs/49288579986) and [run 49288568902](https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform/actions/runs/49288568902), both successful. **Main commit:** pending approved merge.

## Submission email draft — do not send automatically

Subject: Software Developer Intern assessment submission — Lostory — Bhavya Chauhan

Hello Frigga Cloud Labs team,

Please find my Software Developer Intern assessment project, Lostory, at https://github.com/bhavi834/Lostory--A-Smart-Community-Powered-Lost-Found-Platform. The README contains setup instructions, architecture, screenshots, testing evidence and a local demonstration guide. I would be glad to walk through the implementation and technical decisions.

Regards,
Bhavya Chauhan
