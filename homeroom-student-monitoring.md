# Project Plan: Homeroom Student Monitoring & Approvals Rebuild (Theo dõi học sinh) - Frontend Only

This document maps out the specific frontend implementation steps, task dependencies, and file structures required to rebuild the approvals page into the student monitoring dashboard for class advisors (GVCN) without changing the backend database.

---

## Project Type
WEB / FRONTEND ONLY (Next.js frontend with mock client state & localStorage persistence)

---

## Success Criteria
1. Replaces the mock tab `Phê duyệt` with `Theo dõi học sinh` in layout navigation.
2. Complete rowspan-capable table showing: STT, Student Name + Code, Semester/Yearly rows, all taught subjects, average GPA per period, academic rank, and class advisor comment.
3. Interactive semester grade modal with dispute and verification triggers (client state simulation).
4. Working client-side calculation for subject GPAs, total average (weighted), and MoET Circular 22 academic ranks.
5. LocalStorage persistence for advisor comments and dispute statuses.
6. Functional client-side export to Excel (HTML Excel XML format) and sync from system simulation.
7. Clean code with standard styling conforming to existing project design guidelines.

---

## Tech Stack
- **Frontend**: Next.js 16 (App Router), Tailwind CSS v4, Radix/Shadcn UI, Lucide Icons, Framer Motion
- **Libraries**: None added (use standard XML Blob for Excel export)

---

## File Structure

```plaintext
VDT-EduTranscript/
└── frontend/
    ├── app/
    │   └── teacher/
    │       └── teacher-book/
    │           ├── layout.tsx             # [MODIFY] Change approvals tab to student-monitoring
    │           └── student-monitoring/
    │               ├── page.tsx           # [NEW] Main table list with rowspan grids
    │               └── mock-monitoring-data.ts # [NEW] Comprehensive student grade mock records
    ├── components/
    │   └── gradebook/
    │       └── DetailGradeModal.tsx       # [NEW] Student term details dialog with dispute actions
    └── services/
        └── student-monitoring.ts          # [NEW] Frontend storage & simulation helper
```

---

## Task Breakdown

### Task 1: Frontend Layout and Navigation Update (P0 UI/UX)
- **Agent**: `frontend-specialist`
- **Skills**: `nextjs-react-expert`, `frontend-design`
- **Description**: Rename navigation tab, update routes, remove old approvals page.
- **Dependencies**: None
- **INPUT**: `frontend/app/teacher/teacher-book/layout.tsx`
- **OUTPUT**: Updated layout navigation, deleted `frontend/app/teacher/teacher-book/approvals` directory
- **VERIFY**: Run frontend dev server, navigate to tab and check it points to `/teacher/teacher-book/student-monitoring`.

### Task 2: Mock Data & Calculations Helper (P1 Core Logic)
- **Agent**: `frontend-specialist`
- **Skills**: `nextjs-react-expert`, `clean-code`
- **Description**: Create the student data set (15-20 students) and implement client-side GPA and rank calculations matching MoET Circular 22.
- **Dependencies**: None
- **INPUT**: Circular 22 specifications
- **OUTPUT**: `mock-monitoring-data.ts`, `services/student-monitoring.ts`
- **VERIFY**: Unit test or print calculated ranks for a variety of student cases (Excellent, Good, Pass, Fail).

### Task 3: Student Monitoring Dashboard Grid (P2 UI/UX)
- **Agent**: `frontend-specialist`
- **Skills**: `nextjs-react-expert`, `frontend-design`
- **Description**: Create the main complex grid table with rowspan layout, action buttons, search, filter and advisor comments inputs. Integrate with client state.
- **Dependencies**: Task 2, Task 1
- **INPUT**: API mock format, Tailwind styles
- **OUTPUT**: `frontend/app/teacher/teacher-book/student-monitoring/page.tsx`
- **VERIFY**: Visually audit the grid on desktop and mobile. Confirm rowspan cells align perfectly.

### Task 4: Detailed Grade Modal & Disputes UI (P2 UI/UX)
- **Agent**: `frontend-specialist`
- **Skills**: `nextjs-react-expert`, `frontend-design`
- **Description**: Implement the detail popup showing subject detail scores, verify status, and dispute popovers.
- **Dependencies**: Task 3
- **INPUT**: Student grade rows
- **OUTPUT**: `frontend/components/gradebook/DetailGradeModal.tsx`
- **VERIFY**: Open modal by clicking "Học kỳ I" or "Học kỳ II" and verify data and dispute interactions.

### Task 5: Client-side Excel Exporting (P2 Core Logic)
- **Agent**: `frontend-specialist`
- **Skills**: `nextjs-react-expert`, `clean-code`
- **Description**: Add XML/HTML blob builder to download table contents formatted for MS Excel (retains colors and rowspans).
- **Dependencies**: Task 3
- **INPUT**: Table data state
- **OUTPUT**: Excel export utility integrated into page actions
- **VERIFY**: Click "Xuất Excel" and open file in MS Excel or Google Sheets.

### Task 6: Testing & Quality Audit (P3 Polish)
- **Agent**: `test-engineer`
- **Skills**: `testing-patterns`, `code-review-checklist`
- **Description**: Verify calculations against Circular 22 cases, test Excel export output, audit contrast ratios and touch target compliance.
- **Dependencies**: Task 4, Task 5
- **INPUT**: Completed code
- **OUTPUT**: Verification reports
- **VERIFY**: Run `npm run lint` and `npm run build` on frontend.

---

## Phase X: Final Verification

- [ ] Lint check passes on frontend
- [ ] Next.js build runs without errors
- [ ] Socratic Gate check passes
- [ ] No purple/violet color hex codes added (The Lila Rule)
- [ ] Contrast ratio audit passes WCAG AA
- [ ] Excel output verified on MS Excel / LibreOffice
