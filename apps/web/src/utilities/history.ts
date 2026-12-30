/** One line of a history: what applied from this moment on. */
type Entry = { from: string };

/**
 * Adds `next` to a history (oldest first) when it differs from the last entry. A last entry that
 * starts later than `next`, such as a subscription that has yet to start, never applied: `next`
 * takes its place and its start.
 */
export const addToHistory = <T extends Entry>(
    history: readonly T[],
    next: T,
    isSame: (a: T, b: T) => boolean,
): T[] => {
    const last = history.at(-1);

    if (!last) return [next];
    if (isSame(last, next)) return [...history];
    if (new Date(last.from) >= new Date(next.from)) {
        return [...history.slice(0, -1), { ...next, from: last.from }];
    }

    return [...history, next];
};

/** The entry that applied at a moment, or undefined before the first one. */
export const entryAt = <T extends Entry>(
    history: readonly T[],
    at: Date,
): T | undefined => history.findLast(({ from }) => new Date(from) <= at);
