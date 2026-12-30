# Simple and Advanced views

Product proposal · 30 December 2026 · Read-only · Synthetic examples

The owner should be able to identify the next decision, see whether work is moving, and follow any claim back to evidence. Both views use the same selected snapshot, stable record IDs and [product contracts](product-contracts.md). This proposal makes no change to the current release boundary or navigation.

## Simple view

Use Home as the default. Preserve NOW, the next commitment, TODAY and BUSINESS PULSE in their existing order. Keep Home, Today and More on phones. Offer **Advanced** under More and as a clearly labeled destination in the wider layout. No new persistent preference is needed.

Answer five questions in priority order. Emphasize decisions and exceptions. Reserve the smallest area for milestones, with an extra line only when a material release changed.

1. **What needs me?** NOW shows one explicit decision or action, its consequence, the recommended choice and a path to the full packet. Retain View all and the grouped exception behavior. Show Needs Eddie only for an explicit owner decision or action with INTERRUPT relevance. A stalled job alone never qualifies.
2. **What failed or stalled?** Show the affected outcome, how long it has waited, who owns recovery, the next safe step and when the evidence was observed. Keep unknown telemetry distinct from a confirmed failure. Group retries under the same work item. Link to the affected step.
3. **What is working right now?** Show current work by product or goal, responsible role, last verified progress and next checkpoint. A heartbeat establishes contact only. Keep a running job distinct from a verified result.
4. **What is costing us money?** Show measured spend and the relevant period, followed by unexpected changes and known limits. Separate the included allowance, estimated consumption and invoiced spend. Unknown pricing, missing telemetry and stale balances stay visible.
5. **What shipped or reached a milestone?** Show a verified release, accepted deliverable or meaningful recovery with a version, date, outcome and proof. Keep ordinary task completions and routine green checks out of this summary. Build success alone cannot establish that a release shipped.

The questions describe information needs, not five mandatory new tiles. Use existing cards and summaries when possible. When a decision already appears in NOW, show a cross-reference in the relevant summary. Do not multiply the owner's work through repeated cards.

### A short walkthrough

A fictional report worker finishes. A source page is missing. Home shows **Coverage incomplete** under stalled work and identifies the recovery owner. The report has no milestone and no owner decision. Opening it shows the expected source, the missing page and the last verified checkpoint. A later complete replay can clear the exception. The report reaches the milestone list only when its separate acceptance evidence arrives.

## Advanced view

Use a searchable directory with eleven sections. On narrow screens, drill down one level at a time. Preserve existing routes, Today, Client Ops and the current GM, Systems, Finance, Growth and Security views. These sections group existing destinations and future capabilities without creating a second work tracker.

1. **Overview** — Business health, decisions, active exceptions, commitments and verified outcomes by period. Show the scope and freshness of each summary.
2. **Organization** — Roles, reporting relationships, responsibilities, primary product ownership, backup coverage and workload. Identify unassigned work without assuming an idle agent is available.
3. **Live Activity** — Parent and child work, model or worker, timing, last confirmed event, waiting reason and retry history. Offer tree, timeline and accessible list views over one event set. Label a historical snapshot with its observation time.
4. **Products** — Roadmap, milestones, current version, release readiness and unresolved dependencies. Separate planned, built, accepted, released and verified-in-use states.
5. **Automation** — Scheduled occurrences, dependencies, retries, queue age, delivery confirmation and recovery status. Distinguish a trigger receipt from a worker starting, finishing and delivering a verified result.
6. **Inference** — Actual provider and model where permitted, fallback reason, input and output, cached input, attempts, quota and cost provenance. Compute the input hit rate only from comparable cached-input and total-input counts. Show unknown when the denominator is missing or zero.
7. **Engineering** — Repository, exact revision, tests, security checks, review, deployment and recovery. Show expected checks alongside executed checks. Skipped, unavailable and failed have different meanings.
8. **Research** — Findings, source coverage, comparison period, duplicates, evaluation decisions and links to durable evidence.
9. **Software** — Licenses, renewal and refund windows, owners, actual use, overlap, portability and cost. Keep subscription charges distinct from usage estimates.
10. **Approvals** — Explicit owner packets, impact of delay, options, recommended choice, cost, reversibility and safe work while waiting. Opening a packet cannot approve or execute the action.
11. **Evidence** — Source, record ID, version, observation time, freshness, coverage and acceptance criteria. Link back to the work and show superseded evidence separately from the active record.

## Drill-down and trust

- From a summary, open the filtered list, then a work item, then the specific evidence behind the claim. Preserve the original filter and selected item on Back. A deliberate primary-tab tap still resets that destination to the top.
- Display source, time, status and next responsible role in text. Use color as reinforcement. Keep a keyboard-operable list alternative for every graph. No hover-only evidence or gesture-only navigation.
- Use the existing read-only [board proposal](https://github.com/LowcountryDigitalWorks/owner-console/issues/18) as another view of work. Moving between a board, a graph and a list must preserve the work ID. Allow one dependency to link to multiple tasks without counting it multiple times.
- A future communication layer may supply a message thread, acknowledgement and linked work. A future governance layer may supply assignment, review and budget information. Keep message delivery, task completion, owner escalation, approval and verification independent. There is no send, retry, approval, deployment or provider mutation in this proposal.
- Current prototypes use synthetic fixtures only. Any future data needs separate approval and a sanitized typed representation. Keep unknown, stale, unavailable and partial information visible. Never manufacture a zero or an all-clear. Retain the [security boundary](security.md).

## Acceptance examples for a future prototype

- Calm Home keeps the next commitment visible and hides routine completion noise. An explicit decision opens exactly one packet. A blocked task with a recovery owner creates no owner request.
- An acknowledged message with a missing result remains unresolved. A queued request that never started stays distinct from a failed run. A stop request without a terminal observation stays unconfirmed.
- A completed worker with partial source coverage stays out of milestones. A release with its accepted version and delivery proof appears once, even if it took several attempts.
- A missing cost stays unknown. Cached input without measured total input has no hit percentage. A required check skipped on the candidate revision cannot satisfy the console's evidence summary.
- From any of the five summaries, follow a synthetic item to its evidence and back without losing the filter. Retain the existing grouped exception behavior, scenario isolation, theme behavior and mobile navigation.
- Test keyboard use, visible focus, screen-reader labels, reduced motion, light and dark themes, a narrow phone and 200% zoom. Verify no network requests, model calls, writes or new browser storage during rendering.

The first implementation candidate is a single synthetic journey from an incomplete result on Home to the affected step in Live Activity and its Evidence record. Reuse the existing snapshot and test profiles before adding any new data source.
