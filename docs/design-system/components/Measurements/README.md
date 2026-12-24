# Measurements

All of a member's measurements on Voortgang: pick a value, see its line and its history, and add a new measurement.

**Consumer provides:** the member's `health-measurements`, newest first, and the actions to add, change and delete one.

- **Pick a value** (`.app-chips-row` > `.app-chip`, `aria-pressed`): Gewicht (default), Vetpercentage, Spiermassa, then BMI, Visceraal vet, Botmassa, Basaal metabolisme, Metabole leeftijd, Vochtpercentage. Only values that were measured at least once. On phones the row scrolls sideways.
- **Line:** `.app-spark` as in ProgressStats, with the points spaced by date. With one measurement there is no line, only the row.
- **History** (`.app-hist`): the date, the change since the previous one, the value on the right. No colours or arrows that judge.
- **Adding:** "Meting toevoegen" (ghost) shows the form in place of the list (app: a native sheet). The date is today by default. The three main values are always visible, the rest sits under "Meer waarden van je weegschaal". "Vul in wat je weet. De rest mag leeg blijven." At least one value is needed.
- **Fields:** `.app-input` with the unit inside (`.app-unit`), `inputmode="decimal"`, and a comma or a point both work. BMI is worked out from height and weight, so ask for the height once.
- **Out of range:** one line under the field ("Vul een gewicht tussen 20 en 400 kg in."), limits as in `data-schema.md`.
- Pressing a row opens the same form to change or delete it. Members change their own measurements only; coaches can read them.
- **Empty:** the empty state of ProgressStats, with "Meting toevoegen" under it. Never orange.
