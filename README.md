# StackOverHub — Collaborative Technical Learning, Community & Browser Studio

> **Craftsman Technical Architecture & Multi-Role Engineering Platform**  
> Grounded editorial aesthetic inspired by Linear, Notion, and Read.cv.  
> **Strict No-AI-Slop standard:** Zero neon glow, zero purple/cyan cyber-gradients, zero floating 3D orbs.

---

## 1. Architectural Overview & System Design

StackOverHub connects the entire developer growth loop into a unified platform:
1. **Technical Community:** High-reputation Q&A threads, accepted solution badges, and peer voting.
2. **Structured Learning Tracks:** Courses across Web Dev, Distributed Systems, Databases, AI, and IoT with practical exercise challenges.
3. **Collaborative Project Management:** Team Kanban boards, milestone tracking, member rosters, and AI task decomposition.
4. **StackOverHub Studio (Multi-Language Browser IDE):** Monaco Editor (`#30364F` dark theme with warm tokens) supporting 6 live languages across 4 modes: **Web Bundle (`HTML + CSS + JS`)** in a sandboxed `iframe` (`sandbox="allow-scripts"`), plus **Python 3 (`main.py`)**, **C (`main.c`)**, and **C++ (`main.cpp`)** executed live via `api.onlinecompiler.io` (with `/api/studio/run` CORS-safe proxy, interactive `stdin`, `stdout`/`stderr`, execution verdict, and timing).
5. **Verifiable Digital Credentials:** Cryptographically anchored (SHA-256) digital skill certificates validated via code execution and instructor rubrics.
6. **HubAgent (AI Companion):** 4 distinct modes (Pedagogical Tutor, Studio Coding Assistant with diffs, Project Assistant with confirmation safety, and Community Search).

---

## 2. Design System & Palette Tokens

Strictly configured in `client/tailwind.config.js` and `client/src/index.css`:

| Token | Hex | Role |
| :--- | :--- | :--- |
| **Primary Canvas** | `#F0F0DB` | Soft Cream Alabaster background, main reading surfaces |
| **Secondary Surface** | `#E1D9BC` | Warm Sand/Oat cards, sidebars, headers, modal surfaces |
| **Muted Borders** | `#ACBAC4` | Cool Slate Gray `1px` structural borders, dividers, inactive states |
| **Primary Ink** | `#30364F` | Deep Charcoal Navy headings, active navigation, Monaco dark theme |
| **Success / Verified** | `#3B6E52` | Muted Forest Green for passed rubrics and verified certificates |
| **Warning / Pending** | `#B87D3B` | Warm Ochre for pending reviews and challenge tags |
| **Danger / Error** | `#9E3B3B` | Muted Crimson for moderation flags and error consoles |

**Typography:**
- **Headings & Prose:** Plus Jakarta Sans / Inter
- **Code & Metadata:** JetBrains Mono / Fira Code

---

## 3. The 5 Dedicated Role Perspectives

Use the **Role Switcher Pill** in the top navigation bar to seamlessly test all 5 perspectives:

1. **Public Visitor (Visiteur):** Landing overview, public discussions, shared projects, course catalog, and public skill portfolio.
2. **Learner (Apprenant):** Active tracks, milestone progress bars, pending challenges, joined projects, earned certificates, and one-click launch into Studio IDE.
3. **Instructor (Formateur):** Curriculum authoring, practical exercise rubric creator, student progress monitor, and manual submission review queue for issuing certificates.
4. **Moderator (Modérateur):** Community health console, flagged incident queue (spam, off-topic, plagiarism), and moderation enforcement actions.
5. **Admin (Administrateur):** Master user directory, server-side RBAC permission switching, platform statistics, and system audit logs.

---

## 4. Database Schema (21 Core Entities)

Configured with Prisma ORM (`server/prisma/schema.prisma`):
1. `User` — Authentication credentials, roles, reputation scores, profiles.
2. `Role` — `VISITOR`, `LEARNER`, `INSTRUCTOR`, `MODERATOR`, `ADMIN`.
3. `Community` — Technical spaces (Web Engineering, Distributed Systems, AI).
4. `CommunityMember` — User memberships and community roles.
5. `Post` — Questions, Technical Solutions, Discussions with tags & markdown.
6. `Comment` — Answers, nested discussion replies, and accepted solutions.
7. `Vote` — Upvotes and downvotes with user reputation synchronization.
8. `Project` — Personal and collaborative team projects.
9. `ProjectMember` — Team roster (`LEAD`, `DEVELOPER`, `REVIEWER`, `CONTRIBUTOR`).
10. `Task` — Kanban milestone tasks (`TODO`, `IN_PROGRESS`, `REVIEW`, `DONE`).
11. `Course` — Structured learning tracks with domains and difficulty levels.
12. `Lesson` — Step-by-step reading modules with duration and code examples.
13. `Enrollment` — Learner enrollment and percentage progress tracking.
14. `Exercise` — Coding challenges and rubrics.
15. `Submission` — Learner-submitted code, scores, and instructor feedback.
16. `Skill` — Competencies and mastery validation criteria.
17. `UserSkill` — Progress towards skill validation.
18. `Certificate` — Verifiable credentials with IDs e.g. `CERT-SO-2026-X892` and SHA-256 hashes.
19. `Notification` — System and activity alerts.
20. `Report` — Moderation incident tickets.
21. `AgentSession` — HubAgent conversational history across the 4 modes.

---

## 5. Security & Engineering Safeguards

- **Sandboxed Execution:** The in-browser IDE isolates untrusted code using `sandbox="allow-scripts"` on an opaque origin, preventing access to the host app's `localStorage` or session cookies.
- **Console Hijacking Relay:** Sandboxed `console.log`, `info`, `warn`, and `error` calls are relayed via `postMessage` directly to the interactive Studio Console panel.
- **Server-Side RBAC:** Express middleware strictly guards role-restricted endpoints (`requireRole('INSTRUCTOR', 'ADMIN')`).
- **Human-in-the-Loop Confirmation:** HubAgent proposals (modifying Kanban tasks or code diffs) require explicit user modal confirmation before mutation.

---

## 6. How to Run Locally

### Start Backend API Server
```bash
cd server
npm install
npx prisma generate
npx prisma db push
npx ts-node prisma/seed.ts
npm run dev
# Server running at http://localhost:5000
```

### Start Frontend Client
```bash
cd client
npm install
npm run dev
# Client running at http://localhost:5173
```

