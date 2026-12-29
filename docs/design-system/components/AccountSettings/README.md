# AccountSettings

The account part of Ik: the member's details, password, language and logging out.

**Consumer provides:** `users` `name`, `email` and `language`, and the actions to change the password, change the language and log out.

- **Account** (`.app-list` > `.app-set`, rows of at least 64px): Naam and E-mailadres are read only, because only the gym can change them: "Klopt je naam of e-mailadres niet? Geef het door aan je coach." Wachtwoord is a link with `chevron-right`.
- **Password:** its own form with Huidig wachtwoord and Nieuw wachtwoord, each with the `eye` toggle from Login. "Annuleren" (ghost) and "Opslaan" (`sl-btn-ink`). Errors stand under the field they are about, and what was typed stays.
- **Language:** two `.app-chip` buttons, "Nederlands" and "English", with `aria-pressed`. A choice applies at once, to the emails too.
- **Uitloggen** (ghost) stands alone at the bottom, without a confirmation.
- Order on Ik: SubscriptionCard, CreditHistory, AccountSettings. Never orange.
