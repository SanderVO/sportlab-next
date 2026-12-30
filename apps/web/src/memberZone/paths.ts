/** The URLs of the detail pages under Events in the member zone. */

export const EVENTS_PATH = "/dashboard/events";

export const memberEventPath = (eventId: number): string =>
    `${EVENTS_PATH}/${eventId}`;

/** Under Events, like in the navigation: programs have no item of their own. */
export const memberProgramPath = (programId: number): string =>
    `${EVENTS_PATH}/programma/${programId}`;
