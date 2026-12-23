# 知行 Zhixing
*Learn Chinese. Live Chinese.*

A personal Mandarin course for one learner getting back to Chinese and heading to Shanghai. It installs on an iPhone or iPad from the browser, works offline, and needs no account and no paid service.

**What's in it:** 80 units (312 lessons) from first sounds to HSK 4 on the November 2025 syllabus, one continuing story with a fixed cast, 250 branching conversations, stories and everyday texts to read and hear, spaced review of every word in four separate skills, handwriting with stroke checking, a pronunciation lab, twenty practice papers, a map of Shanghai life with missions, a business course, and a language-pledge mode. Exact counts: [docs/CONTENT_INVENTORY.md](docs/CONTENT_INVENTORY.md).

**Before you trust it:** the lessons were written and checked with AI. No native-speaking teacher has reviewed them. See [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md).

## Run it
Needs Node 22 or newer.
```
npm install
npm run dev        # http://localhost:5173
npm run build      # checks the content and types, then writes dist/
npm run preview    # serves dist/
npm test           # logic and content tests
npm run test:e2e   # browser tests, needs Playwright (npm i -g playwright) and a build
```
To use it on a phone it has to be online at an `https` address: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Then [docs/INSTALL.md](docs/INSTALL.md) for iPhone and iPad.

The optional AI tutor is a separate server function:
```
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
```

## Change a sentence
All course text is in `content/`, one plain text file per unit, story or scene. Edit it, run `npm run content`, and any mistake in the format is reported with its line. The rules are in [docs/CONTENT_STANDARDS.md](docs/CONTENT_STANDARDS.md).

## Documents
| | |
|---|---|
| [PROJECT_PLAN](docs/PROJECT_PLAN.md), [PROGRESS](docs/PROGRESS.md), [TASKS](docs/TASKS.md), [NEXT_SESSION](docs/NEXT_SESSION.md) | What was planned, what's done, what's left, where to pick up |
| [ARCHITECTURE](docs/ARCHITECTURE.md), [DECISIONS](docs/DECISIONS.md) | How it works and why |
| [CURRICULUM_MAP](docs/CURRICULUM_MAP.md), [CONTENT_INVENTORY](docs/CONTENT_INVENTORY.md), [COVERAGE_REPORT](docs/COVERAGE_REPORT.md), [STORY_BIBLE](docs/STORY_BIBLE.md) | The course |
| [TEST_REPORT](docs/TEST_REPORT.md), [KNOWN_ISSUES](docs/KNOWN_ISSUES.md), [docs/review](docs/review) | What was checked, and what a human still should |
| [SOURCES](docs/SOURCES.md) | Data sources and licenses |
