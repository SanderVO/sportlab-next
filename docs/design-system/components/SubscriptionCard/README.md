# SubscriptionCard

The member's subscription under Ik: what they have, what it costs and whether it is active.

**Consumer provides:** the member's current `subscriptions` doc with its `plan` and `price` (the same one Credits uses), or nothing.

- **Shape:** `.app-card` with the eyebrow "Je abonnement", the plan name, a status tag, the price in Anton (`.app-price`, "€ 89" "per maand") and `.app-facts`.
- **Facts:** Groepslessen "9 per maand" and Personal training "2 per week" (leave a type out when the plan gives 0), Volgende betaling (`currentPeriodEnd`), Lid sinds (`startedAt`).
- **Status:** `active` → `ink` tag "Actief" · `trialing` → `ink` tag "Proefperiode", with "Loopt tot" · anything else → outline tag "Niet actief" with the `sand` notice and the sentences from Credits.
- **Cancelled but still running** (`cancelAtPeriodEnd`): stays "Actief"; "Stopt op 31 december" replaces the next payment.
- **None:** "Nog geen abonnement." and "Vraag je coach wat bij je past. Open gym kun je wel al boeken."
- **Price:** from `amountCents`, `currency` and `interval`, formatted with `Intl`; cents only when they aren't zero. No price known: leave the line out.
- Members can't change or cancel here; the last line says who to ask. No orange, no red.
