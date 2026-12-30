import { notFound } from "next/navigation";

/** The id in a detail page's URL, or a 404. */
export const routeId = (id: string): number => {
    // A Postgres integer; anything longer would make the query fail.
    if (!/^[1-9]\d{0,8}$/.test(id)) notFound();

    return Number(id);
};
