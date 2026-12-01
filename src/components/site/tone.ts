/**
 * The block grounds from the "Sportlab page blocks" design, one per
 * `backgroundColor` option:
 *
 * - Grijs (`backgroundPage`, the default) → `surface-page`.
 * - Beige (`backgroundLight`) → `sand`.
 * - Wit (`backgroundWhite`) → `warm-white`.
 * - Zwart (`backgroundDark`) → the `.sl-dark` glow. Never a flat fill.
 *
 * Cards inside a block take the matching card colour from the tone.
 */
export type BlockBackground =
    | "backgroundPage"
    | "backgroundDark"
    | "backgroundLight"
    | "backgroundWhite"
    | null
    | undefined;

export type Ground = "page" | "sand" | "white" | "dark";

export const groundFor = (background: BlockBackground): Ground => {
    switch (background) {
        case "backgroundDark":
            return "dark";
        case "backgroundLight":
            return "sand";
        case "backgroundWhite":
            return "white";
        default:
            return "page";
    }
};

export const toneClass: Record<Ground, string> = {
    page: "tone-page",
    sand: "tone-sand",
    white: "tone-white",
    dark: "tone-dark",
};
