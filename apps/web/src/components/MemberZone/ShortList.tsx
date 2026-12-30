"use client";

import React, { useEffect, useRef, useState } from "react";

import { buttonClasses } from "./styles";

/** The first rows of a list that is already on the page, with a button that shows the rest. */
export function ShortList({
    limit,
    moreLabel,
    moreAriaLabel,
    children,
}: {
    limit: number;
    moreLabel: string;
    /** Starts with `moreLabel` and says of which list, for when there are more on the page. */
    moreAriaLabel: string;
    /** The rows: `li` elements with a key. */
    children: React.ReactNode[];
}) {
    const [expanded, setExpanded] = useState(false);
    const listRef = useRef<HTMLUListElement>(null);

    // The button is gone: keep the focus in the list it belonged to.
    useEffect(() => {
        if (expanded) listRef.current?.focus({ preventScroll: true });
    }, [expanded]);

    return (
        <>
            <ul
                ref={listRef}
                tabIndex={-1}
                className="m-0 flex list-none flex-col p-0 outline-none"
            >
                {expanded ? children : children.slice(0, limit)}
            </ul>
            {!expanded && children.length > limit && (
                <button
                    type="button"
                    onClick={() => setExpanded(true)}
                    aria-label={moreAriaLabel}
                    className={buttonClasses(
                        "ghost-light",
                        "mt-2 self-start max-md:w-full",
                    )}
                >
                    {moreLabel}
                </button>
            )}
        </>
    );
}
