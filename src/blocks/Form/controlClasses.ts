/**
 * Form controls ("Sportlab page blocks", Form): 52px tall, 16px text, a 1px
 * control-border on warm-white, radius-card. Labels sit above the field.
 * An invalid field gets a 2px border in the strong text colour; there is no
 * red in this system.
 */
const base =
    "type-app-input block w-full rounded-card border border-control-border bg-warm-white px-space-16 text-text-strong placeholder:text-text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring aria-invalid:border-2 aria-invalid:border-tone-strong";

export const controlClass = `${base} h-[52px]`;

export const textareaClass = `${base} h-[140px] resize-y py-3.5`;
