# Finance console — backend manifest

The finance console (`index.html`) calls **54** distinct `fin_` database objects. `fin-backend.sql` (reprefixed from the International Trade schema) creates the **27 core** ones. The **27** below are the advanced grading/reporting objects that the game-theory (`sa_`) schema has but International Trade's on-disk SQL does not. Port them from your Strategy Arena project.

## Recommended: one-step port from the sa_ schema

Because the finance console **is** the game-theory console, the exact-match source is the `sa_` schema in your Strategy Arena Supabase project. In the Supabase SQL editor (or via `pg_dump --schema-only`):

1. Dump the definitions of the objects below (functions with `pg_get_functiondef`, views with `pg_get_viewdef`).
2. Search-replace `sa_` → `fin_` in that SQL.
3. Run it in the same project. (This is exactly how each MacroNations course's prefixed schema was created.)

## RPC functions to port (24)

> `fin_adopt_exam()` is now provided directly by `fin-exam-templates.sql` (reprefixed from International Trade), so it is no longer in this port list.

- `fin_add_course_staff()`
- `fin_count_blank_written()`
- `fin_delete_grader_key()`
- `fin_exam_review()`
- `fin_grade_blanks_zero()`
- `fin_grade_breakdown()`
- `fin_has_grader_key()`
- `fin_instructor_grade_written()`
- `fin_instructor_pending_written()`
- `fin_list_course_staff()`
- `fin_list_overrides()`
- `fin_my_resume_counts()`
- `fin_quiz_review()`
- `fin_recompute_all_quiz_scores()`
- `fin_remove_course_staff()`
- `fin_reopen_unanswered_exam()`
- `fin_save_grader_key()`
- `fin_set_exam_override()`
- `fin_set_quiz_override()`
- `fin_student_arena_attempts()`
- `fin_student_full_grades()`
- `fin_student_unfinished_by_exam()`
- `fin_unanswered_exam_preview()`
- `fin_void_arena_attempt()`

## Views to port (2)

- `fin_exam_overrides`
- `fin_quiz_deadline_overrides`

## Until they're ported

The console calls these with `notInstalled()`-style guards in most places, so the affected features (written-answer grading, exam adoption, quiz/exam overrides, arena voiding, and some grade-breakdown/reporting panels) show a 'not installed' notice rather than crashing. Core student flow — sign in, enroll, read chapters, play arenas, take exams, see gradebook — runs on the core objects in `fin-backend.sql`.

---

## Edge Functions — REQUIRED for all server-side grading

Grading in this console family is **not** done in SQL or in the browser — it runs
in Supabase **Edge Functions** (Deno), exactly as in your other MacroNations
courses. These are **not on disk**; they live in the Supabase project and must be
deployed and pointed at the `fin_` tables. Each takes a `course_id` argument.

| Function | Purpose | Used by |
|---|---|---|
| `grade-attempt` | Issues an attempt, auto-grades multiple-choice and **parameterized_numeric** items (evaluates `answer_expr` against the student's draw and `tolerance`), resumes/regrades. Actions: `issue`, `grade`, `resume`, `regrade_numeric`. | Every quiz/exam; **all parameterized_numeric items** |
| `ai-grade` | Scores **written** items against the item's `rubric` + `solution`. | **All written items**; instructor "AI-grade" buttons |
| `notify-prof-request` | Emails instructor on access/grading requests. | Student "request access" flow |

### Why this matters for the expanded bank

`fin-testbank-extra.sql` adds two item types that **cannot be graded without these
functions**:

- **parameterized_numeric** (28 items) — the console shows each student fresh
  numbers from `params_spec` and submits their answer to `grade-attempt`, which
  evaluates `answer_expr` (operators: `+ - * / ( ) ^`, `sqrt()`, `abs()`) and
  compares against `tolerance`. If `grade-attempt` is not deployed for `fin_`,
  these items render but score as ungraded/zero.
- **written** (14 items) — graded by `ai-grade` against the rubric, or by an
  instructor via `fin_instructor_grade_written()`. Without `ai-grade` they sit in
  the "pending written" queue for manual grading.

### Port steps (mirror your other courses)

1. In the Supabase dashboard, copy the `grade-attempt`, `ai-grade`, and
   `notify-prof-request` functions used by your game-theory (`sa_`) course.
2. Make them resolve the `fin_` tables for the finance `course_id` (these
   functions already branch on `course_id`, so deploying them in the same project
   and passing the finance course's id is typically all that's needed — confirm
   any hard-coded table prefixes are `fin_`).
3. Deploy. The multiple-choice bank already works through the same path, so if
   your existing MCQ quizzes grade, `grade-attempt` is reachable; parameterized
   items will then grade automatically too.

Until `ai-grade` is wired, publish written items on the Midterm/Final (left
left unpublished as templates in `fin-exam-templates.sql`; once an instructor adopts the midterm/final into their course you can grade the written items from the console on your own
schedule; the auto-graded chapter quizzes work independently.

---

## Edge functions now ON DISK (created 2026-10-04) — DEPLOY THESE

The finance console was calling the UNPREFIXED `grade-attempt` / `ai-grade` /
`notify-prof-request`. On the shared Strategy Arena project those names belong to
another course (econometrics, `eq_` tables), so finance Practice failed with
"issue failed: Edge Function returned a non-2xx status code."

Fix applied: three `fin-` functions were created under
`supabase/functions/` by reprefixing International Trade's `it-` functions
(`it_`→`fin_` table names only), and the console now invokes the `fin-` names:

- `supabase/functions/fin-grade-attempt/index.ts`   (issue / grade / regrade_numeric)
- `supabase/functions/fin-ai-grade/index.ts`        (written-answer grading)
- `supabase/functions/fin-notify-prof-request/index.ts` (instructor-approval email)

### Deploy (Strategy Arena project)

    supabase functions deploy fin-grade-attempt      --project-ref qgelvmefyexyzpwqupev
    supabase functions deploy fin-ai-grade           --project-ref qgelvmefyexyzpwqupev
    supabase functions deploy fin-notify-prof-request --project-ref qgelvmefyexyzpwqupev

Secrets (RESEND_API_KEY, etc.) are project-level and already set for the other
courses' functions, so nothing new to configure. Keep Verify-JWT ON for
fin-grade-attempt and fin-ai-grade (they read the caller's uid from the JWT).
Then redeploy index.html so the console calls the fin- names.
