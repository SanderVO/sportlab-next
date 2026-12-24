# CancelBooking

The confirmation when a member cancels their own booking: one question, and whether the credit comes back.

**Consumer provides:** the lesson (title, date, time), whether a credit comes back and of which type, and the cancel action.

- Opens from "Afmelden" on DetailHead and NextLesson. Web: `.app-dialog` centred on the `.app-sheet-scrim`, a real `<dialog>`: focus moves in, Escape and "Terug" close it. Phones: `.app-sheet`; in the app the platform's own bottom sheet.
- **In time** (5 minutes or more before the start): "Afmelden voor deze les?" and "… Je krijgt je groepscredit terug."
- **Late** (less than 5 minutes): "Toch afmelden?" and "De les begint over 4 minuten. Je krijgt je groepscredit niet meer terug."
- **No credit used** (open gym, a coach training along): leave the credit sentence out.
- Buttons: "Terug" (ghost) and "Meld me af" (`sl-btn-ink`). No red, no orange, no reason field: a member doesn't have to explain.
- Not possible after the start: "Afmelden" is gone then. If the lesson starts while the dialog is open, show "Deze les is al begonnen." in it.
- Leaving the waitlist needs no confirmation: it costs nothing.
- This is the member's side. A coach cancelling the whole lesson is CancelLessonSheet.
