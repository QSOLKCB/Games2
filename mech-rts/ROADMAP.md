# Iron Citadel roadmap

The [original mech RTS proposal](../docs/GAME_IDEAS.md) opens the Tactical Systems batch after [Frontline Works #37](https://github.com/QSOLKCB/Games2/pull/37). Accepted main `33d984cb6fae6e02ba3887df63734836d92b2a53` matched the previous reviewed tree. [Schedule](../docs/IMPLEMENTATION_FIRST.md) · [Play guide](README.md) · [Policy](AGENTS.md)

| Pass | Status | Evidence and remaining work |
| --- | --- | --- |
| MECH_RTS-001 · Implementation | Candidate | [PR](https://github.com/QSOLKCB/Games2/pulls?q=is%3Apr+MECH_RTS-001), [tests and package](docs/QUALIFICATION.md), [provenance](PROVENANCE.md), Omega gate below |
| MECH_RTS-002 · Polish | Deferred until collection implementation finishes | Separate reviewed PR for balance, presentation, onboarding, mobile interaction, accessibility, audio and performance |
| Initial release review | Pending owner approval | Both passes merged, qualifying CI and deployed play, final limitations, human owner playthrough from the cabinet, explicit approval |

## Implementation gate

Ten floating islands combine frame design, heat and cooling, formation controls, linked production, real-time bell scoring and two shield breaches. Skirmish supports three opening budgets and three rival policies. The campaign stores completed islands.

The owner authorises the implementation merge only for one game and its integration after automated tests, packaged play, offline and package verification, all retained packages unchanged, recorded results and limitations, resolved substantive findings and green exact-head CI. Check the current main base, head identity, mergeability, protections and required approvals again. Confirm the merged tree, automatic main workflow and deployed preview.

## Later review

Observe how players discover heat lock, changing bell locations and shield objectives. Measure small-screen accuracy, stack selection and the cost of simultaneous machine movement on physical devices. Test the sound mix with human listeners. Check skirmish openings and whether the long-range loadouts dominate. Recheck package recovery, inputs and the whole cabinet after any changes. Keep dedicated polish and initial release decisions outside this expedition.
