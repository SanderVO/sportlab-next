# HomepageProof

The homepage, lower half: what members say and who coaches them. Reviews, team, Instagram, the FAQ and the end CTA. The first half is Homepage; the header and footer are SiteChrome.

**Consumer provides:** `testimonials` (name, text, Google link), `team` members (name, role, photo), the Instagram posts (image, link), `faq` items (question, answer) and the CTA block's text and links.

- **Reviews** (`.hp-car-track.hp-car-3`): `.hp-review` cards on `surface-card`: an Anton quote mark, the text, then a rule and the author with a `.web-avatar` (initials) and a link to the full review on Google. Long reviews end with "…" and "Lees verder op Google"; short ones link "Bekijk op Google".
- **Team** (`.hp-car-track.hp-car-4`): `.hp-member` with a 4:5 `.web-photo`, the name in Poppins 700 and the role in `hp-small`. A member without a photo shows the dark placeholder with "Foto · Naam".
- **Carousels:** a scroll-snap track, never auto-advancing. The controls are 44px outline buttons (`.hp-car-btn`, disabled at either end) and a counter such as "1–3 van 6" (`aria-live="polite"`). The track is focusable and keyboard-scrollable, has `role="region"`, `aria-roledescription="carrousel"` and a label. Cards per view: 3 and 4 on desktop, 2 and 3 below 1100px, 1.12 and 1.35 on phones (the next card peeks out; the counter is hidden). The counter and the buttons count whole cards: `round((width + gap) / (card width + gap))` per page.
- **Instagram:** a heading `@sportlabgroningen` in `hp-d-m`, a `sl-btn-ghost-light`, and six square `.web-photo` links in a row (three per row on phones). The links name the post in `aria-label`; the images are decorative.
- **FAQ** (`.hp-faq` on `surface-card`): the title and the contact lines on the left, native `<details>` on the right (the first one open). The `+` / `–` marker is a 36px ring, filled `ink` when open. Answers use plain Dutch, in `hp-body` size 16. The contact line is a `sl-btn-ink` "App ons via WhatsApp" plus a phone link, never orange.
- **End CTA** (`.hp-cta.sl-dark`, inset): one message: "Alles begint met een proefles.", one sentence, the orange `sl-btn-cta` and one `.hp-link`. No kapstok, no haakjes, no stats.
- **Orange:** only the CTA button in this half.
- **Motion:** the carousels and the Instagram hover zoom respect `prefers-reduced-motion`.
