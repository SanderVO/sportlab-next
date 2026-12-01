"use client";

import { useFormContext } from "react-hook-form";

/** The error under a field: an "!" mark and a plain sentence, never colour alone. */
export const Error = ({ name }: { name: string }) => {
    const {
        formState: { errors },
    } = useFormContext();
    return (
        <div
            role="alert"
            className="type-b-meta mt-space-8 flex items-center gap-space-8 font-semibold text-tone-strong"
        >
            <b
                aria-hidden="true"
                className="inline-flex size-5 flex-none items-center justify-center rounded-full bg-tone-secondary text-xs text-tone-on-secondary"
            >
                !
            </b>
            {(errors[name]?.message as string) || "Dit veld is verplicht."}
        </div>
    );
};
