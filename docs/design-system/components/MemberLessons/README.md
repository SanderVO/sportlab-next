# MemberLessons

Lessen on the web: the timetable to book from, the member's credits, what they're enrolled in, and the lessons they followed.

**Consumer provides:** everything the parts need: WeekStrip (the week's lessons), LessonCard, Credits, LessonThumb (enrollments and history).

- Order: MemberNav (Lessen current) · eyebrow "Week 45 · 2 – 8 november" + `app-h1` "Lessen" · `.app-row` with two columns: a wide one (`.wide`: Ingeschreven, then the Rooster card with the WeekStrip and the chosen day's LessonCards) and a side column (`.side`: Credits, then Gevolgde lessen).
- **Ingeschreven** comes first: it is what the member already planned. It shows the first 3 lessons, then "Toon alle 7" (ghost; "Toon minder" to close), so the timetable stays in view. Without any booking or waitlist place the whole card is left out and Rooster moves to the top.
- **Gevolgde lessen** shows 5 lessons, then "Toon oudere lessen" adds 5 more. The rows are the narrow ones (`.app-trow.col`, see LessonThumb).
- From 768px to 1023px everything is one column: Credits, Ingeschreven, Rooster, Gevolgde lessen.
- **Orange:** none on this page. The header button "Les boeken" is `sl-btn-ink` and jumps to `#rooster`; booking happens with the ghost buttons in the cards.
- Below 768px this page uses MemberLessonsApp's layout.
- Links: "Bekijk je credits en abonnement →" goes to Ik › Abonnement, "Logboek →" to Voortgang.
