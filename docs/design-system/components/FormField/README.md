# FormField

A labelled text field for forms on the website, with its error, disabled look and the messages around it. The member area and the app use `.app-field` (see Login) instead.

**Consumer provides:** the label, the input type and `autocomplete`, the error text, and the form's submit, success and failure messages. Dutch, *je/jouw*.

- **Field:** the label above the input, 6px apart: Poppins 600 14/22 in `text-strong`. The input is 52px tall with 16px side padding, `app-input` text (16px, so iOS doesn't zoom), a 1px `control-border` on `surface-field`, and `radius-card`. No placeholder-only fields.
- **Layout:** fields 16px apart in one column. Only short pairs that belong together sit side by side with 12px between them (Voornaam and Achternaam), also on phones.
- **Card:** a form sits on a `surface-card` card with `space-28` padding.
- **Ask for little:** only ask for what is needed, and say under the button what happens with it (`small`, `text-muted`).

| State | Look |
|---|---|
| Focus | 2px `focus-ring` outline, 2px offset |
| Error | A short line under the field in `text-strong` (`small`): "Vul een geldig e-mailadres in." What was typed stays. Never only a red border. |
| Disabled | Label and text in `text-muted`, `line` border, `surface-card` fill |

**Messages** replace or sit above the button, with `radius-card` and 16px / 20px padding: one line in `promise` (`text-strong`) and an optional line in `body` (`text-body`).

| Message | Ground | Use |
|---|---|---|
| Status | `sand` | Success, or why the form can't be used right now. `role="status"` |
| Error | `surface-field` with a 1px `control-border` | Sending or loading failed. `role="alert"` |

- **Submit:** one `sl-btn-cta`, full width, 48px tall. Disabled: a `line` fill with a `text-body` label. The button then says why ("Vol", "Beschikbaarheid laden…").
- **Bot check:** Cloudflare Turnstile sits right above the button in a 65px frame with a `line` border and `radius-chip`, so the form doesn't jump when it loads.
- **Accessibility:** a real `<label>` for every input. An error is linked with `aria-describedby`, and the input gets `aria-invalid`. After a successful submit, move focus to the status message.
- **Orange:** only the submit button.
