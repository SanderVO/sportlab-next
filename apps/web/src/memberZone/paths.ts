/** The URLs of the pages in the member zone that are linked from more than one place. */

export const EVENTS_PATH = "/dashboard/events";

export const memberEventPath = (eventId: number): string =>
    `${EVENTS_PATH}/${eventId}`;

/** Under Events, like in the navigation: programs have no item of their own. */
export const memberProgramPath = (programId: number): string =>
    `${EVENTS_PATH}/programma/${programId}`;

export const PROGRESS_PATH = "/dashboard/voortgang";

/** The logbook on Voortgang. */
export const LOGBOOK_PATH = `${PROGRESS_PATH}#logbook`;

export const ME_PATH = "/dashboard/ik";

export const PASSWORD_PATH = `${ME_PATH}/wachtwoord`;
