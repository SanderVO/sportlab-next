# Login

The sign-in screen for the member area, on web and in the app: a photo panel with the one campaign line, and a short form.

**Consumer provides:** the auth action (Payload `members` login), the forgot-password link (Payload reset flow), the proefles link for non-members and any error message.

- **Web:** `.app-login`, two halves that wrap on narrow screens. Left `.app-login-photo` with `high-five-after-class.jpg`, a top and bottom shade, the `SPORTLAB` wordmark and the kapstok once: eyebrow "ONE MORE REASON" + "TO KEEP GOING." in Anton 72px. Right `.app-login-form`: eyebrow, `app-h1` "Welkom terug.", one muted line, the fields, "Ingelogd blijven", the orange "Inloggen" (full width, 52px), a rule and the proefles link.
- **App (and web below 768px):** the photo becomes a 312px header with the line at 44px; the form is a sheet that overlaps it by 16px. "Ingelogd blijven" is dropped (the app stays signed in) and "Wachtwoord vergeten?" moves under the button.
- **Shade (`ink` over the photo, top to bottom):** 75% at 0%, 50% at 18%, 0% at 42%, 72% at 68%, 92% at 100%. In the app the wordmark sits lower, so there the 50% stop is at 30% and the 0% stop at 48%.
- **On the photo:** the eyebrow is `text-on-panel-muted`, not `text-on-panel-eyebrow`: that one is too dark on this photo. The wordmark and the line are `white`. Every text must stay at 4.5:1 or more on the brightest spot behind it, from 360px to 1920px wide. Measure again when the photo changes.
- **Wordmark on phones:** 24px from the left. Web: 24px from the top. App: 62px from the top, below the status bar.
- **Fields:** `.app-field` with the label above, `.app-input` (52px, 16px text so iOS doesn't zoom, `control-border` on `surface-field`). The password toggle is an `eye` icon button (`aria-label="Wachtwoord tonen"`, 44px).
- **Orange:** only "Inloggen". The proefles link is a `.web-link` in `text-strong`.
- **Errors:** a short Dutch line under the field in `text-strong` 14px ("Dit e-mailadres en wachtwoord horen niet bij elkaar."), and keep what was typed. Never only a red border.
- App: offer Face ID / fingerprint after the first login through the platform's own prompt; no custom UI needed.
