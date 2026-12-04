# Triage Labels

The skills speak in terms of five canonical triage roles. This file maps those roles to the actual label strings used in this repo's issue tracker (Linear, team AWKALE).

| Label in mattpocock/skills | Label in our tracker | Meaning                                  | Paired Linear state |
| -------------------------- | -------------------- | ---------------------------------------- | ------------------- |
| `needs-triage`             | `needs-triage`       | Maintainer needs to evaluate this issue  | Triage              |
| `needs-info`               | `needs-info`         | Waiting on reporter for more information | Backlog             |
| `ready-for-agent`          | `ready-for-agent`    | Fully specified, ready for an AFK agent  | Todo                |
| `ready-for-human`          | `ready-for-human`    | Requires human implementation            | Todo                |
| `wontfix`                  | `wontfix`            | Will not be actioned                     | Canceled            |

When a skill mentions a role (e.g. "apply the AFK-ready triage label"), use the corresponding label string from this table.

These labels live in a single-select label group named `triage` in Linear, so an issue carries at most one of them: applying a new one replaces the old. When changing a triage label, also move the issue to the paired state.

Edit the "Label in our tracker" column to match whatever vocabulary you actually use.
