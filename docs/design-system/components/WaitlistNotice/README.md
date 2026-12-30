# WaitlistNotice

A `sand` notice at the top of Overzicht when a spot opens up for a lesson or an event the member is waiting for.

**Consumer provides:** the lesson (title, date, time, coach) of a `lesson-enrollment` with status `waitlisted` and `waitlistNotifiedAt` set, or the event (title, date, time, place) of an `event-registration` with status `waitlist` and `waitlistNotifiedAt` set, and the confirm / decline actions.

- `.app-notice`: eyebrow "Wachtlijst", "Er is een plek vrij bij {les}." (Poppins 600), one line with the date, time and coach and what happens if they don't respond, then "Bevestig plek" (`sl-btn-ink`) and "Laat plek gaan" (`sl-btn-ghost-light`).
- **Event:** the same notice and words, with the place instead of the coach: "Zaterdag 20 december om 10:00, Sportlab."
- Shown above everything else, once per offered spot; it disappears after confirming or declining. If several spots are offered at once, lessons and events together, show the soonest and the others in their rows and cards.
- `sand`, not orange: it's important but it isn't the screen's main action. Also send a push notification (app) and an email with the same words.
- **Dark theme:** the notice stays `sand` with ink text and buttons. Put `data-theme="light"` on `.app-notice`.
