# EventDetail

The public page of one event, `/evenementen/[slug]`: what it is, when and where, and an optional form to sign up as a guest or a member. In the member area an event uses DetailHead instead.

**Consumer provides:** the `events` doc (`title`, `description`, `content`, `eventType`, `bannerImage`, `startsAt`, `endsAt`, `location`, `address`, `eventStatus`, `previousStartsAt`, `signupEnabled`), Sportlab's address from the `organization` global, and the live sign-up status (state, spots left, the signed-in member). Fields: see `events` in `data-schema.md`.

## Layout

- **Ground:** `surface-page`, `web-container` (1200px) wide. The page has no block colours of its own.
- **Breadcrumb:** "Evenementen · {titel}" in `web-meta`. The first part links to the overview: `text-strong`, underlined.
- **Head:** the row of EventTimeline, larger. The date column (132px), then the 1px `ink` line with its 9px dot, then the title in `web-h1` (Poppins, as entered), the description in `web-lead` and a Tag with the type. The line runs down the whole page beside the content.
- **Columns:** the photo (16:10, `radius-card`) and the text on the left, 380px (320px below 1200px) with the facts and the sign-up card on the right.
- **Text (`content`):** `web-body`, headings in `web-h2` and `web-h3`, links in `text-strong` and underlined.
- **No image:** the dark glow with the `SPORTLAB` wordmark, as in EventTimeline.
- **Below 1024px:** one column in this order: head, photo, facts, text, sign-up. The line only runs beside the head. The title is `heading-warm`, the text `lead`. The facts card gets a "Naar inschrijven" button (`sl-btn-ink`) that jumps to the form, but only while the form is open, full or loading.

## Facts

A `surface-card` card with one row per fact: the label in `text-muted` (84px), the value in Poppins 600 `text-strong`, both `web-small`, split by `line`.

- **Datum · Tijd · Locatie**, and **Plekken** ("Nog 8 van 24" or "Vol") only when sign-up is on and the event has a `capacity`.
- **Locatie:** the name, with the address under it in `text-body`, regular weight. An event without its own address shows Sportlab's.

## Moved or cancelled

A `sand` note right under the title, in the style of the status message in FormField.

| `eventStatus` | Note | Sign-up |
|---|---|---|
| `cancelled` | "Dit evenement gaat niet door." | Hidden |
| `rescheduled` | "Dit evenement is verplaatst naar {datum}." and "Eerst stond het gepland op {oude datum}." | Stays |

The page keeps working under the same address. Participants also get an email (see Email).

## Sign-up

Off by default (`signupEnabled`). When it is off there is no card and no mention of signing up. When it is on, a `surface-card` card "Inschrijven" follows the facts, built from FormField.

| State | Card |
|---|---|
| Open, guest | Voornaam, Achternaam, E-mailadres, the bot check, "Schrijf je in →" `cta`, and the privacy line |
| Open, member | "Je bent ingelogd als {naam}. We gebruiken de gegevens van je account." and "Schrijf je in →" `cta` |
| Member is registered | Status "Je staat ingeschreven." and "Afmelden" ghost |
| Guest, after sending | Status "Gelukt, check je mail." The form is gone. |
| Full | Status "Dit evenement is vol." with the form still visible but disabled, the button says "Vol" |
| Not open yet | Status "Inschrijven kan vanaf {datum} om {tijd}." No form. |
| Closed | Status "De inschrijving is gesloten." No form. |
| Loading | The form, disabled, with "Beschikbaarheid laden…" on the button |
| Loading failed | Error message and "Probeer opnieuw" `sl-btn-ink` |

- **No waitlist here.** Guests and members both see "vol" on this page. The waitlist is only in the member area (DetailHead, EventCard).
- **Guests:** no account needed. Ask for a name and email address only. 90 days after the event the data is wiped: the first name becomes "Gast".
- **Cancelling as a guest** goes through the link in the confirmation email, to a page with one card: "Afmelden voor dit evenement?" with "Afmelden" (`cta`, the only action there), then the status "Je bent afgemeld." A broken link says "Deze afmeldlink is ongeldig."
- **Orange:** only the sign-up button, or the cancel button on the cancel page.
