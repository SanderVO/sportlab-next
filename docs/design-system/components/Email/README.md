# Email

Transactional emails for Sportlab (proefles, account, lidmaatschap, lessen, evenementen, webshop, websiteformulieren): a light, readable letter with an ink header, built so Resend and every mail client keep the styling. Every email uses the same header, card and footer; only the content blocks differ.

**Sender:** every email comes from **Team Sportlab** (`Team Sportlab <hallo@sportlab.nl>`), and replies go to the same inbox.

**Consumer provides:** the copy and data per email (Dutch, *je/jouw*), a subject line, an inbox preview line (≈ 90 characters), absolute https URLs for the links, and the footer reason ("Je ontvangt deze e-mail omdat …").

## Anatomy (600px)

- **Ground:** `surface-page`, 32px around the card (0 on phones).
- **Header:** `ink` band, `radius-card` on top. `SPORTLAB` wordmark in `white` (Bebas Neue, 22px, +0.13em) left, `GRONINGEN` eyebrow in `text-on-panel-eyebrow` right. Typeset, never an image.
- **Body:** `warm-white` card, 40px padding (24px on phones), `radius-card` at the bottom. In order: eyebrow (`eyebrow`, `text-eyebrow`), heading (Poppins 700 28/34, `text-strong`, sentence case, ends in a full stop), body (Poppins 400 15/24, `text-body`), then the blocks below.
- **Footer:** on `surface-page`. Small `ink` wordmark with the social links on the right (`INSTAGRAM · FACEBOOK`: Archivo 700 11px spaced caps in `ink`, stacked under the wordmark on phones; typographic, no icons), then "Vragen? Beantwoord deze e-mail gewoon", address and site link (`ink`, underlined), and the reason line, all Poppins 12/18 in `text-muted`. Transactional, so no unsubscribe link.

## Blocks

| Block | Use |
|---|---|
| **CTA button** | THE action, one per email. `cta` fill, `on-cta` (ink) label, Poppins 600 15px, 48px tall, `radius-pill`. Outlook desktop gets a VML roundrect in the same colours (square corners there are fine). |
| **Detail list** | Facts to act on: date, time, coach, plan, price. `sand` box, `radius-card`; labels in Archivo 700 11px spaced caps (`text-muted`, 4.97:1 on sand), values in Poppins 600 15px `ink`, rows split by `line`. |
| **Steps** | Up to 3 short lines: what to bring, how to start. Number in Anton 20px `ink` ("01"), text in Poppins. |
| **Order table** | Webshop lines: name (600) + variant (13px muted), quantity, price right-aligned; a 2px `ink` rule above the totals. |
| **Fallback link** | Auth emails only: "Werkt de knop niet?" with the raw URL, 12px. |
| **Text link** | `ink`, underlined, weight 600. Never orange. |
| **Sign-off** | "Tot snel," + name in 600 and role in `text-muted`. Defaults to **Team Sportlab**; the proefles and welcome emails sign with the coach. |

## The templates

| Template | Eyebrow · heading | CTA |
|---|---|---|
| ProeflesBevestigd | GRATIS PROEFLES · Je proefles staat gepland. | Zet in je agenda |
| EmailBevestigen (Payload verify) | ACCOUNT · Bevestig je e-mailadres. | Bevestig je e-mailadres |
| WachtwoordReset, `soort="vergeten"` (Payload forgot password) | ACCOUNT · Kies een nieuw wachtwoord. Link 1 uur geldig. | Kies een nieuw wachtwoord |
| WachtwoordReset, `soort="nieuw"` (new account, first password) | ACCOUNT · Kies je wachtwoord. Subject "Je Sportlab-account staat klaar", link 7 dagen geldig. | Kies je wachtwoord |
| Welkom | LIDMAATSCHAP · Welkom bij Sportlab, {naam}. | Plan je eerste training |
| EvenementInschrijving (guest or member signs up) | EVENEMENT · Je bent ingeschreven. | Bekijk het evenement |
| EvenementVerplaatst (`eventStatus` `rescheduled`) | EVENEMENT · Dit evenement is verplaatst. | Bekijk het evenement |
| EvenementGeannuleerd (`eventStatus` `cancelled`) | EVENEMENT · Dit evenement gaat niet door. | Bekijk andere evenementen |
| WachtlijstPlek (a spot opens up in a full lesson) | WACHTLIJST · Er is een plek vrijgekomen. | Plek bevestigen |
| WachtlijstPlekEvenement (a spot opens up at a full event) | WACHTLIJST · Er is een plek vrijgekomen. | Plek bevestigen |
| FormulierBericht (message from a website form) | No eyebrow or heading of its own: staff write the text in Payload. | None |
| BestellingBevestigd (webshop) | BESTELLING {nr} · Bedankt voor je bestelling. | Bekijk je bestelling |

### Event emails

- **Detail list:** Datum, Tijd and Locatie (with the address when the event has its own). Moved: "Nieuwe datum" first, then "Eerst gepland op".
- **Afmelden** is a text link under the button, with "Kun je er niet bij zijn?" before it. Guests have no account, so this link is their only way to cancel. The cancelled email has no such link: there is nothing left to cancel.
- **Moved:** say that the registration stays valid ("Je inschrijving blijft gewoon staan.").
- **Who gets them:** everyone who is registered, guests and members. Members get it in the language of their account, guests in Dutch.

### Waitlist emails

- **Who gets it:** the first member on the waitlist, in the language of their account. Only members can be on a waitlist, so there is no guest version.
- **Copy:** name the lesson or event in 600 and say that the spot is reserved ("De plek is voor jou gereserveerd.").
- **Detail list:** Datum and Tijd of the lesson. An event adds Locatie, as in the other event emails. The button opens the member area.
- **Event:** "Laat je plek gaan" is a text link under the button, with "Kun je er niet bij zijn?" before it, so the spot goes to the next member. The lesson email has no such link: letting go happens in the member area.

### Website form email

- **Content:** exactly what staff wrote in the form's settings, with the visitor's answers filled in. It gets the header, card and footer, and no sign-off: staff write their own.
- **Text styles:** headings in Poppins 700 `text-strong` (h1 28/34, h2 22/30, h3 18/26, h4 15/24), body text, lists, and links as the text link block.
- **Answers table** (all answers in one go): Poppins 400 15/24 `text-body`, rows split by `line`, directly on the card. Not the `sand` detail list, because answers can be long.
- **Language:** the frame is always Dutch.

## Rules

- **Orange:** only the CTA button. Headings, links and numbers stay `ink`.
- **One look:** no photo headers, kapstok, haakjes or stickers in any email, the welcome email included. Variation comes from the content blocks only.
- **Copy:** Dutch, sentence case, short. Lead with what happened ("Je proefles staat gepland."), then what to do. No emoji.
- **Contrast:** every pair is AA: `text-body` on `warm-white` 10.7:1, `text-muted` on `warm-white` 5.85:1, on `sand` 4.97:1, on `surface-page` 4.63:1, `ink` on `cta` 6.96:1.

## Why it survives Resend and mail clients

- Layout is nested `<table role="presentation">` (no flex, grid or CSS variables); every style is inline, with hex values from this system's tokens. The `<style>` block only adds the phone breakpoint and client fixes, so Gmail stripping it costs nothing but the phone padding.
- Fonts: Anton, Poppins, Archivo and Bebas Neue load from Google Fonts where the client allows (Apple Mail, iOS Mail). Gmail and Outlook use the fallbacks: Impact / Arial Narrow for Anton, Arial Narrow / Arial for the wordmark, Helvetica / Arial for Poppins and Archivo.
- Colour scheme is declared light (`color-scheme: light`), so Apple Mail keeps the brand colours; clients that force dark mode invert a palette that stays legible.
- No images: the wordmark is live text and nothing depends on a background image, so emails look the same with images blocked.
- Every email ships an HTML and a plain-text part, and stays far below Gmail's 102 KB clipping limit (8–14 KB).
- Resend sends the HTML untouched. Click tracking rewrites the link URLs only.

The website builds these emails from plain HTML templates in `apps/web/src/emails/`. The address and social links in the footer come from the Organization settings in Payload. Email clients can't read `tokens.css`, so `apps/web/src/emails/tokens.ts` holds the same hex values; update it when a colour token here changes.
