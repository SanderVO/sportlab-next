/** A page number can't ask for more than this many pages. */
export const MAX_PAGES = 100;

/** A search param that can be in the URL more than once: the first one counts. */
export const single = (
    value: string | string[] | undefined,
): string | undefined => (Array.isArray(value) ? value[0] : value);

/** The page number of a "show older" param; anything else is page 1. */
export const pageOf = (value: string | string[] | undefined): number => {
    const page = Number(single(value));

    return Number.isInteger(page) && page > 0 ? Math.min(page, MAX_PAGES) : 1;
};
