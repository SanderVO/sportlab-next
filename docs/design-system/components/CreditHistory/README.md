# CreditHistory

Where a member's credits came from and what they were used for, per period, under Ik.

**Consumer provides:** per credit type and period: the plan's credits, the `credit-adjustments` (`amount`, `source`, `reason`, `addedBy`) and the enrollments that used a credit. The rules are in Credits.

- **Shape:** `.app-card` "Creditoverzicht", per period an `.app-eyebrow-row` ("Groepslessen · november", "8 van 10 over") and `.app-list` with `.app-hist` rows. The total includes the adjustments, and the rows add up to what is left.
- **Rows:** lessons first (newest first), then adjustments, then "Van je abonnement".

| Row | Second line | Amount |
|---|---|---|
| Lesson title | "Do 5 november · ingeschreven", "· gevolgd" or "· niet gekomen" | −1 |
| Lesson title | "Di 3 november · te laat afgemeld" | −1 |
| "Extra credit van Jesse" (`manual`), "Extra credit" (`stripe`, `system`) | `reason`, as entered | +1 |
| "Credit minder (Jesse)" | `reason` | −1 |
| "Van je abonnement" | the plan name | +9 |

- A lesson cancelled in time, or one that didn't go ahead, isn't listed: it cost nothing.
- Plus and minus are plain text in `text-strong`, with a real minus sign (−). No green or red.
- Each period shows its first 5 rows; "Toon alle 9" (ghost) opens the rest.
- Shows the current month and week; "Toon eerdere periodes" (ghost) adds 5 older ones at a time. Periods without credits or lessons are left out.
- An earlier period reads "5 van 9 gebruikt" and shows the plan and credits of that time (`planHistory` of the subscription, `creditHistory` of the plan), not today's. After a switch halfway, the plan at the end of the period counts.
