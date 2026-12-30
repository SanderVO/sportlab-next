# DetailHead

The top of a detail page in the member area: a photo with the title, the facts, and the one action that fits this member right now.

**Consumer provides:** the `lesson`, `event` or `program`, its image, the free spots, and this member's enrollment or registration and credits.

- **Shape:** the back link (`.app-crumb`, "‹ Lessen"; 44px tall, close to the header and the card: about 20–28px of visible space on both sides), then `.app-card.flush` with `.app-media.l` (320px; 240px on phones): the type tag, the date in Archivo caps and the title as the page's `h1`. App: the native stack back button instead of `.app-crumb`.
- **Image:** the same fallback chain as LessonCard. `alt=""`: the title says what it is.
- **Body** (`.app-detail-body`): `.app-facts` on the left, `.app-detail-act` on the right; on phones the action comes under the facts.
- **Facts:** lesson: time, coach, spots, cost. Event: description, place (with the address under it; without its own address, Sportlab's), spots, sign-up deadline. Program: description, dates, number of weeks, final event. Leave a row out when there is no value.
- **Orange:** the action that books something is `sl-btn-cta`, because it is why the member is here. The header button is then `sl-btn-ink`. Every other state has no orange.

| State of a lesson | Action | Line under it |
|---|---|---|
| Open | "Inschrijven" `cta` | "Je hebt nog 8 van 9 groepscredits voor november. Gratis afmelden kan tot 18:25." |
| Ingeschreven | `ink` tag, then "Afmelden" ghost → CancelBooking | "Gratis afmelden tot 18:25." |
| Al begonnen | `ink` tag, no button | "De les is begonnen. Afmelden kan niet meer." |
| Vol | "Op wachtlijst" `cta` | "Vol · 2 op de wachtlijst. De wachtlijst kost geen credit." |
| Op de wachtlijst | outline tag "Wachtlijst · 2e", then "Van de wachtlijst af" ghost | "Je krijgt bericht zodra er een plek vrij is." |
| Plek aangeboden | "Bevestig plek" `cta`, "Laat plek gaan" ghost | "Bevestigen kost 1 groepscredit." |
| Geen credits, niet in abonnement, abonnement niet actief | disabled `.app-btn-off`, words as in LessonCard | when there are new credits |
| Dicht | none | "Je kunt deze les niet zelf boeken. Vraag het je coach." |
| Eigen les: this person is one of the lesson's `coaches` | none | "Je geeft deze les zelf, dus je kunt niet meedoen." |
| Gevolgd | outline tag with `check` | "6 van 8 oefeningen gelogd." |
| Gaat niet door | `sand` notice with `cancelReason` | "Je credit is terug." |

- **Personal training** (`pt`) is always *Dicht* for members: a coach plans it with them. Once planned they see *Ingeschreven* and can cancel. Semi-personal training is booked like a group lesson, with a PT credit.
- **Events:** the same body. Registered shows the `ink` tag and "Afmelden". The waitlist has the same states, words and buttons as in the table, without the credit sentences: a full event "Op wachtlijst" `cta` with "Vol · 3 op de wachtlijst.", waiting "Wachtlijst · 2e", and an offered spot "Bevestig plek" `cta` and "Laat plek gaan" ghost with "De plek is voor jou gereserveerd." After `signupCloseAt` the line "Inschrijving gesloten." Events cost no credit. With EventCard and WaitlistNotice, this is the only place where an event has a waitlist: the public page (EventDetail) just says it is full.
- **Event moved or cancelled** (`eventStatus`): a `sand` notice. Cancelled: "Dit evenement gaat niet door.", without an action. Moved: "Dit evenement is verplaatst naar {datum}." with "Eerst stond het gepland op {oude datum}.", above the normal action, because a registration stays valid.
- **Programs:** no action for members yet; a coach enrolls them. Show "Vraag je coach om mee te doen."
