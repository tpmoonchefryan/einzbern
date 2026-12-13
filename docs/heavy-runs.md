<!-- SPDX-License-Identifier: Apache-2.0 -->
# Heavy runs and gate evidence

A device admits one heavy run by default. The explicit
`execution.maxConcurrentHeavyRuns` limit still applies across projects.
An enabled `execution.memoryPolicy` also limits root reservations in the same
resource domain. Each root spends the remaining worker and memory capacity.
Child controllers subdivide that reservation. A missing CPU observation cannot
justify a second root. High pressure or insufficient headroom can prevent
admission even with a free count slot.

## Reading a wait

`HEAVY_SLOT_WAITING` is a JSON line on stderr when the observed holders change
and about every 30 seconds while waiting. `waitedMs` measures this caller's wait.
Each holder has a slot name, PID, known command, acquisition time and elapsed
`heldMs` if available. The project tag is the first 12 hex digits of the SHA-256
of the supplied project ID. It identifies the initial acquiring project for a
shared batch. Unknown fields are null. A tag is for correlation only.

Press Ctrl+C in the waiting terminal to stop that request. Do not remove a
slot file or signal a holder. A later invocation checks ownership again.
Unknown liveness and foreign hosts are insufficient grounds to reclaim a slot.
Library callers can pass an AbortSignal. A cancelled memory wait releases the
caller's count slot. Memory admission normally fails immediately on pressure.
An explicit retry budget allows resampling and reports
`MEMORY_BUDGET_WAITING` when the cause changes. Gate execution timeouts do
not extend the queue budget.

## Which checks can finish early

A non-release gate with declared reuse inputs can verify an existing successful
receipt before acquiring a slot when admission cannot affect the command or
fingerprinted environment. This requires matching inputs, tools, outputs and
raw log evidence. An active memory policy or inherited memory lease keeps CLI
checks on the regular admission path. A miss drops the proof lock before
waiting for a slot and checks the proof again under lock after admission.

All actual gate commands still require admission. Neither a short previous
duration nor a command name permits a cold run outside the cap. Release checks
run again. The original plan order, prior results, raw log references and
work bindings still apply. A package check alone cannot close a work item.
See [verification evidence](verification-evidence.md).

## Rollback

Drain the candidate's own work and revert its local commit, then rebuild.
No new device setting, daemon or ledger migration is required. Retain existing
locks, leases and original evidence.
