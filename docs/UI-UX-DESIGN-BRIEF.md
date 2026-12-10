# UI/UX Design Brief

## 1. Experience Goal
- **Desired feeling:** Calm, analytical, trustworthy, and clear—like a scientific command-centre and research bench where participants and researchers can inspect controls, understand effects and limits, and review structured evidence without noise.
- **Three visual adjectives:** Structured, legible, deliberate.
- **What the design must avoid:** Decorative complexity that competes with participant tasks, dark patterns, guilt language, urgency pressure, or manipulative anthropomorphic feedback.

## 2. Users and Context
- **Primary users:** Participants completing bounded scripted tasks (in a distraction-free shell) and researchers/co-design facilitators/reviewers/administrators using role-aware research and governance workspaces.
- **Device and environment:** Current stable desktop browsers (Chrome, Edge, Firefox) and responsive modern mobile browsers, supporting local development and controlled research environments.
- **Accessibility needs:** Target WCAG 2.2 AA for core participant and researcher workflows—keyboard operation, clear focus indicators, sufficient contrast, accessible labels, screen-reader support, and zoom support.

## 3. Visual Direction
- **Colour palette and roles (proposed tokens; verify contrast for WCAG 2.2 AA during implementation):**
  - **Canvas (`#0B1220`):** Application background / dark shell.
  - **Surface (`#111C2E`):** Navigation and primary panels.
  - **Raised surface (`#17263B`):** Cards, drawers, and dialogs.
  - **Primary accent (`#8B7CFF`):** Primary action and selected navigation.
  - **Secondary accent (`#35C6D8`):** Information state and secondary highlights.
  - **Text primary (`#F4F7FB`):** Main text on dark surfaces.
  - **Text secondary (`#A9B7C9`):** Supporting text.
  - **Success (`#42B883`):** Verified successful state only.
  - **Warning (`#E6A23C`):** Caution and review-needed state.
  - **Danger (`#E45B67`):** Destructive action or blocking failure.
- **Typography:** Clean modern sans-serif and monospace typography with consistent sizing, weights, line heights, and readable text scale (with adjustable text where feasible).
- **Icon direction:** Clean UI icons (such as Lucide) paired with clear text labels and accessible names.
- **Image or illustration direction:** Data-first interface focused on transcripts, control panels, tables, timelines, and summaries rather than decorative illustrations.
- **Surface and border treatment:** Consistent `8–12 px` corner radius across cards/controls and `4, 8, 12, 16, 24, 32 px` spacing scale with clear surface hierarchy.

## 4. Layout System
- **Content width & grid:** Structured multi-panel layouts with clear visual hierarchy, generous spacing, and low-noise data presentation.
- **Spacing scale:** `4, 8, 12, 16, 24, 32 px`.
- **Section rhythm:** Clear separation between navigation chrome, context/status headers, primary task/workspace content, and feedback/event timelines.
- **Responsive breakpoints:** Desktop views with collapsible left navigation and top bar; mobile/narrow screens adapt cleanly (sidebar becomes an accessible drawer on narrow screens; critical controls remain visible).

## 5. Component Language
- **Button:** Variants/states for primary, secondary, outline, destructive, disabled, and loading; visible focus, accessible name, and duplicate-submission protection.
- **Form field:** States for default, focused, invalid, disabled, and read-only; persistent labels and programmatically associated inline error messages.
- **Data table:** States for loading, populated, empty, and error; supports sorting, filtering, or pagination with keyboard navigation, named row actions, and responsive alternatives.
- **Dialog/drawer:** Modes for view, edit, confirm delete, and details; focus trap, safe `Escape` handling, and focus restoration to trigger.
- **Status badge:** States such as draft, approved, active, paused, withdrawn, and failed; always pairs text label with colour (never colour alone).
- **Chart:** States for loading, no data, valid data, partial data, and error; includes text summary, accessible table alternative, sample size, and denominator.
- **Timeline:** Displays event type, timestamp, actor scope, and outcome with chronological semantics and non-colour event labels.
- **Toast/alert:** Variants for success, info, warning, and error; announces status updates and uses persistent alerts for blocking errors.

## 6. Screen Direction
- **Command Centre:** Verified project status cards, milestone timeline, recent activity, live service health, and module navigation.
- **Companion Lab (`/companion` & `/session/[sessionId]`):** Scenario header, transcript, task instructions, response/actions panel, and progress indicator; distraction-free participant shell without researcher navigation or analytics.
- **Memory & Control Lab (`/memory` & `/boundaries`):** Simulated memory list (category, provenance, scope, revisions), edit drawer, delete confirmation, boundary panel, and event timeline; states what controls change, what they do not change, and reversibility.
- **Experiment Studio (`/experiments`):** Protocol version selector, condition editor, scenario/task builder, rubric editor, and validation panel; used/approved versions read-only.
- **Research Intelligence (`/analytics`):** Dataset selector, filters, metrics, charts, missingness, and export actions showing sample size, numerator/denominator, filters, and freshness.
- **Co-Design, Literature, Assistant, Model Lab, Governance, Reproducibility & Documentation:** Dedicated views with provenance, citations/verification badges, isolated sandbox banner, role/consent/retention/audit controls, immutable manifests, and status labels (`PLANNED`, `IMPLEMENTED`, `TESTED`, `RESEARCH-VALIDATED`).

## 7. Interaction and Motion
- **Purposeful transitions:** Clear, low-noise state transitions for navigation, drawers, and status updates.
- **Feedback moments:** Reflect persisted server results (not optimistic assumptions alone), disclose control effects/limits/reversibility before or at use, and confirm actions clearly.
- **Reduced-motion behaviour:** Respect user motion preferences and avoid distracting or decorative motion.

## 8. Accessibility
- **Contrast:** Verify all proposed tokens and surfaces against WCAG 2.2 AA contrast thresholds during implementation and adjust if needed.
- **Keyboard use:** Full keyboard operation (`Tab`, `Enter`, `Space`, `Escape`) across navigation, forms, tables, drawers, and participant tasks.
- **Focus states:** Clear, high-visibility focus rings on interactive elements; trap focus inside modal dialogs and return focus on close.
- **Tap targets & text sizing:** Accessible interactive control sizes and readable text scaling up to 200% zoom without broken layout.

## 9. Consistency Rules

### Always use
- Exact module and capability names from the master specification (`Command Centre`, `Companion Lab`, `Memory & Control Lab`, `Experiment Studio`, `Research Intelligence`, `Citizen Co-Design Studio`, `Literature Intelligence`, `AI Research Assistant`, `Model Evaluation Lab`, `Documentation Centre`, `Security & Governance`, `Reproducibility Centre`).
- Explicit numerators, denominators, filters, and freshness timestamps on analytics metrics; explicit status labels (`PLANNED`, `IMPLEMENTED`, `TESTED`, `RESEARCH-VALIDATED`).
- Clear disclosure of what a control changes, what it does not change (including that simulated memory deletion does not delete external AI provider data), and whether it is reversible.

### Never use
- Color alone to convey status or score meaning.
- Dark patterns, guilt language, urgency pressure, or manipulative anthropomorphic feedback in participant flows.
- Fabricated sample records/metrics in empty states or unverified claims (`completed`, `secure`, `validated`, `production-ready`, `effective`) without supporting evidence.
```[cite: 3]

---

Once you paste that into `UI-UX-DESIGN-BRIEF.md` and save it, let me know if you approve this `UI-UX-DESIGN-BRIEF.md` so we can move on to **File 5 of 6: `BACKEND-SCHEMA.md`**[cite: 2, 3].

<FollowUp label="Want me to write File 5 (BACKEND-SCHEMA.md) right after you approve the UI/UX brief?" query="Yes, I approve UI-UX-DESIGN-BRIEF.md. Please give me File 5 of 6: BACKEND-SCHEMA.md based on the v3.0 specification."/>

<ElicitationsGroup message="How would you like to proceed next?">
  <Elicitation label="Approve UI/UX brief and generate BACKEND-SCHEMA.md" query="I approve UI-UX-DESIGN-BRIEF.md. Please give me File 5 of 6: BACKEND-SCHEMA.md based on the v3.0 specification."/>
  <Elicitation label="Request edits to UI-UX-DESIGN-BRIEF.md first" query="I want to edit something in UI-UX-DESIGN-BRIEF.md before moving to BACKEND-SCHEMA.md."/>
</ElicitationsGroup>