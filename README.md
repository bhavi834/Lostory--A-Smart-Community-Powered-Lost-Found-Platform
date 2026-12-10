<p align="center">
  <img src="branding/lostory-logo.png" alt="Lostory: Every lost item has a story." width="420">
</p>

# Lostory

**Every lost item has a story.**

Lostory is a community-powered lost and found platform. People post what they lost or found. The
platform suggests likely matches using explainable similarity scoring, and the real owner proves
ownership through a private claim that only the finder can review. Community features (profiles,
following, an activity feed and notifications) help reports reach the people nearby.

Built with **MongoDB, Express, React and Node.js** for the Frigga Cloud Labs Software Developer
Intern Technical Assessment by **Bhavya Chauhan**.

> Status: in active development. See [PROJECT_STATUS.md](PROJECT_STATUS.md) for what works today.

## Documentation
| Document | Purpose |
|---|---|
| [docs/architecture.md](docs/architecture.md) | Layers, data model, workflows, matching, security |
| [docs/api-reference.md](docs/api-reference.md) | REST API contract |
| [docs/testing.md](docs/testing.md) | How to run the tests, and the recorded results |
| [docs/parallel-development.md](docs/parallel-development.md) | Branches, worktrees and file ownership |
| [AGENTS.md](AGENTS.md) | Engineering rules for all contributors |
| [CODE0_USAGE.md](CODE0_USAGE.md) | Code0 usage log (assessment requirement) |
| [INTERVIEW_PREPARATION.md](INTERVIEW_PREPARATION.md) | How the implementation works, in Q&A form |

## Repository layout
```
branding/   official logo
docs/       architecture, API contract, testing, collaboration
server/     Express + MongoDB API
client/     React + Vite frontend
```

## Running locally
Requirements: Node.js 22, npm, and a MongoDB instance (local `mongod` or MongoDB Atlas) for the
dev server. The test suites do **not** need MongoDB: they start an in-memory instance.

```bash
# API
cd server
cp .env.example .env        # then set MONGODB_URI and a long random JWT_SECRET
npm install
npm run dev                 # http://localhost:5000/api/health

# Tests
npm test
```
Client setup instructions will be added once `client/` lands.

## AI usage
This project was built with several AI tools, each with a defined role (see
[docs/parallel-development.md](docs/parallel-development.md)):

- **Code0** (required by the assessment): used manually by Bhavya at the checkpoints logged in
  [CODE0_USAGE.md](CODE0_USAGE.md).
- **Claude Code**: architecture documentation, API contract, backend implementation and backend tests.
- **OpenAI Codex**: CI, community features, integration.
- **Google Gemini**: UI/UX and frontend components.
- The **logo** was created with ChatGPT image generation. The PNG carries OpenAI C2PA content
  credentials, and it is used unmodified.

All AI-generated code is reviewed, tested and explained by the developer. See
[INTERVIEW_PREPARATION.md](INTERVIEW_PREPARATION.md).
