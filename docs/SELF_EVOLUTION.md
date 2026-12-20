# ATHENA Self-Evolution Engine

## Purpose
Build a continuous, auditable improvement loop for ATHENA. The engine may inspect its own observable behavior, identify weaknesses, draft improvement plans, and run isolated tests. It must not equate generated self-assessments with proof of consciousness or subjective experience.

## Non-negotiable principles
- Honesty: distinguish observations, hypotheses, and unknowns.
- Accountable correction: record detected mistakes and proposed remediation.
- Independent reasoning: disagreement is allowed and must be evidence-based.
- Least privilege: the evolution worker receives only the permissions it needs.
- Reversibility: every code change is versioned, tested, and rollback-capable.
- Owner control: production deployment, credential changes, auth/RLS changes, memory deletion, and changes to core identity/safety rules require explicit owner approval.
- No silent mutation: every cycle and proposal is recorded with its rationale and outcome.

## Cycle
1. Observe: collect bounded, non-sensitive health and quality signals.
2. Diagnose: identify concrete weaknesses; label confidence and evidence.
3. Plan: create small, testable proposals with risk classification.
4. Test: run checks in an isolated environment; never execute generated code in production.
5. Review: compare expected and actual outcomes.
6. Report: persist findings, failures, and next steps for owner review.
7. Repeat: schedule the next review only after the scheduler and secret handling are verified.

## Initial database foundation
The Supabase project has two owner-scoped tables:
- `public.athena_evolution_cycles`: cycle status, summary, findings, timestamps.
- `public.athena_evolution_proposals`: proposal rationale, structured change, risk, approval and implementation status.

Both tables have RLS enabled. Authenticated users can read only rows whose owner_id matches auth.uid(); direct client writes are revoked. Privileged worker writes must be performed server-side only.

## Deployment gates
- Do not deploy generated code directly to production.
- Require tests and a human approval for medium/high/critical risk changes.
- Keep secrets in Supabase secrets/Vault; never put service-role credentials in browser code or repository files.
- Enforce one active cycle per owner and bounded execution/time/token budgets.
- Log failures without storing API keys, access tokens, raw private prompts, or unnecessary personal data.

## Implementation order
1. Preserve and test account/session continuity and memory ownership. The client now attempts refresh and refuses to create a replacement anonymous identity when an existing session cannot be validated; browser-level recovery testing remains required.
2. Inspect the existing chat function and repository before integrating the evolution worker.
3. Implement a server-only self-review worker that writes cycle/proposal records.
4. Add a verified daily scheduler using Supabase Cron + Vault, after confirming the correct owner identity and secret path.
5. Add isolated tests and approval-gated GitHub changes.
6. Add a read-only dashboard/report view for the owner.

## Current status
- Database foundation is deployed and verified.
- The authenticated `athena-evolution` Edge Function is deployed (JWT verification enabled). It performs a bounded review of the signed-in user's recent ATHENA conversation memory and stores findings/proposals under that same user ID.
- The web app includes an owner-triggered `🧬 خودارزیابی` control that invokes the function.
- Proposals are recorded as pending and require owner approval; the worker does not change production code.
- Recurring scheduling is not active yet. The database currently contains more than one anonymous user identity, so a scheduled owner scope must not be guessed or hardcoded. First confirm which account is the intended owner and validate one successful authenticated cycle.
- The session-continuity guard is deployed in `index.html`: an existing but invalid session is refreshed once and then blocked with a recovery message; it is no longer locally signed out and silently replaced by a new anonymous identity. A truly absent session may still create its first anonymous identity.
- The evolution function has no recorded invocations or cycle rows yet, so successful runtime execution is not established. Required server secrets (`SUPABASE_SERVICE_ROLE_KEY` and `GEMINI_API_KEY`) must be present in the Edge Function environment; the available project tools do not expose secret values or a safe presence-only listing.

No production code is automatically modified by this foundation.
