# Homepage

The Sportlab website homepage, top half: the hero with the one campaign line, the intro, the two ways of training and the Performance Cycle teaser. The lower half (reviews, team, Instagram, FAQ, end CTA) is HomepageProof, and the header and footer are SiteChrome. Together they are the Payload blocks of the page, in this order: hero, intro (`mediaContent`), services, program, testimonials, team, instagram, faq, cta.

**Consumer provides:** the block fields from Payload (headline, intro text, photos with alt text, the two service cards, the program with its phases). Copy stays as entered: Dutch in Poppins, English campaign lines in Anton.

- **Page:** `.hp-page` on `surface-page`. Content sits in `.hp-wrap` (max `web-container` 1200px, `space-32` inset, `web-gutter` below 900px). Sections are `space-80` apart (`.hp-section`, 56px on phones).
- **Hero** (`.hp-hero.sl-dark`): full bleed, at least 820px (700px on phones). A photo (`group-class-in-action.jpg`, `object-position` per crop) under `.sl-photo-overlay.strong` and `.hp-hero-scrim` so white type always passes AA. Content sits on the same container as the header, bottom left.
  - One message: the kapstok `ONE MORE REASON` with the haakje `TO START` in `sand` (`.hp-display.hp-d-xl`), one Dutch line in `hp-warm`, and at most two buttons: the orange `sl-btn-cta` "Plan je gratis proefles →" and `sl-btn-ghost-dark` "Inschrijven".
  - **This is the page's one kapstok.** Nothing further down repeats it (see Dosage).
  - **Video:** the live page can lay a muted, looping video over the photo (the photo is its poster). It plays only while the hero is in view, never when `prefers-reduced-motion` or Save-Data is on, and `.hp-video-toggle` (44px, pause / play) is always there. Without the video the toggle is not rendered.
- **Intro:** the eyebrow "Over Sportlab · sinds 2017", the title in `hp-d-l` ("Building stronger bodies": a plain English title, no "one more"), then two columns. Left: the lead paragraph (`.hp-first`, Poppins 600 19px), body copy, one `hp-pull` quote in Anton and a `sl-btn-ghost-light`. Right: a 4:5 photo in `.web-photo` and two `.hp-stat` tiles (Anton number + caption).
- **Services:** `hp-warm` heading with a `.hp-link` on the right, then two `.hp-card`s on `surface-card`: a 3:2 photo, an eyebrow, the title in `hp-d-m` and body text. Personal training may carry one `sl-sticker-label` haakje ("… to get strong"); small group training shows its lesson types as `sl-tag`s. Both buttons are `sl-btn-ink`, never orange.
- **Program** (`.hp-prog.sl-dark`, inset `hp-inset`): eyebrow, title in `hp-d-m`, a short lead and a `sl-btn-sand`, then the ten weeks as `.hp-phases` (a 10-column grid; each `.hp-phase` spans its weeks with `style="grid-column: span N"`). The bar gets lighter for the build-up; the final phase (`.now`) is a `sand` bar. On phones the phases stack as a vertical list.
- **Orange:** the header button, the hero CTA and (in HomepageProof) the end CTA only. Links on light grounds are `ink` and underlined (`.hp-link`).
- **Photos:** the four photos from Assets → Photography, with Dutch alt text describing the scene. Decorative duplicates use `alt=""`.
- **Phones:** below 900px every grid becomes one column. In previews, `.hp-m` forces the phone layout on a 390px frame.
