# SiteChrome

The website's header (desktop and phone), the full-screen mobile menu and the footer. They sit around every page, including the homepage, blog and events.

**Consumer provides:** the menu items and links, the current language (`nl` / `en`), the opening hours, contact details and address, and the WhatsApp link behind the header button.

- **Header** (`.hp-site-header.hp-on-dark`): always dark, 88px tall, inside `.hp-wrap`. The `SPORTLAB` wordmark (`.hp-wm`, Bebas Neue 28px, +0.13em) on the left, the nav in Poppins 600 15px (hover: a 2px underline), the NL / EN switch and one orange `sl-btn-cta` "Gratis proefles" on the right.
  - **Over a hero** it is `.is-overlay.is-top`: fixed and transparent, so the photo shows through. After 10px of scrolling it turns solid `charcoal` (`.is-overlay` without `.is-top`). Pages without a hero use the solid state.
- **WhatsApp button:** when the header button opens a WhatsApp chat, it is the WhatsApp button (`whatsapp` fill, WhatsApp logo, `ink` label; see Brand exceptions in the README) instead of an orange `sl-btn-cta`.
- **Language switch** (`.hp-lang`): a segmented pill with two links, not a dropdown. The current language is filled (`sand` on the dark header, `ink` on light) and carries `aria-current="true"`. Each link has `hreflang`, `lang` and an `aria-label` with the full language name.
- **Phones** (below 1080px): the nav, the switch and the header button collapse into a ghost "Menu" button (`aria-expanded`, `aria-controls`). The header button hides below 560px.
- **Mobile menu** (`.hp-mnav`): a full-screen sheet on `surface-page`, a modal dialog (`role="dialog"`, `aria-modal`). The links are Poppins 700 24px with a "→", separated by `line` rules. At the bottom: an orange `sl-btn-cta` "Plan je gratis proefles →", a `sl-btn-ghost-light` "Inschrijven", the language switch and the phone number. Focus moves to "Sluiten" when it opens and back to "Menu" when it closes; Escape closes it; the page behind doesn't scroll. It is never shown above 1080px.
- **Footer** (`.hp-footer.hp-on-dark`): an `ink` band, five columns (brand and contact, opening hours, general, social, address), then a `line-panel` rule with the copyright and the terms link. Headings are `text-on-panel-eyebrow` spaced caps, links `text-on-panel-muted` (white on hover). Opening hours are a `<dl>`, one row per day; a split day lists both blocks. Two columns below 1100px, one below 560px.
- **No campaign in the chrome:** no kapstok, haakjes or bands in the footer.
- **Focus:** on dark, the `focus-ring` is `warm-white` (`.hp-on-dark`).
