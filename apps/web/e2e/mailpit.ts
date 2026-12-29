import { expect, test } from "@playwright/test";

/** The web address of Mailpit, which catches the emails of the server under test. */
const MAILPIT_URL = process.env.MAILPIT_URL ?? "http://localhost:8025";

type MailpitSummary = { ID: string; Created: string };

type MailpitMessage = {
    ID: string;
    Subject: string;
    HTML: string;
    /** The plain-text version. */
    Text: string;
};

const getJson = async <T>(path: string): Promise<T> => {
    const res = await fetch(`${MAILPIT_URL}${path}`);

    if (!res.ok) throw new Error(`Mailpit answered ${res.status} on ${path}`);

    return (await res.json()) as T;
};

/** Skips the current test when Mailpit isn't running. In CI it must run, so there it fails. */
export const requireMailpit = async () => {
    const isRunning = await getJson("/api/v1/info").then(
        () => true,
        () => false,
    );

    if (process.env.CI) {
        expect(isRunning, `Mailpit runs on ${MAILPIT_URL}`).toBe(true);
    }

    test.skip(!isRunning, `Mailpit isn't running on ${MAILPIT_URL}`);
};

/** The emails to an address, newest first. `since` leaves out those of earlier test runs. */
export const emailsTo = async (address: string, since: Date) => {
    const query = new URLSearchParams({ query: `to:"${address}"` });
    const { messages } = await getJson<{ messages: MailpitSummary[] }>(
        `/api/v1/search?${query}`,
    );

    return messages.filter(({ Created }) => new Date(Created) >= since);
};

/** Waits until an address has received `count` emails and returns the newest. */
export const waitForEmail = async (
    address: string,
    { since, count = 1 }: { since: Date; count?: number },
): Promise<MailpitMessage> => {
    await expect
        .poll(async () => (await emailsTo(address, since)).length, {
            message: `emails to ${address} in Mailpit (does the server have SMTP_HOST set?)`,
        })
        .toBe(count);

    const [newest] = await emailsTo(address, since);

    if (!newest) throw new Error(`No email to ${address}`);

    return getJson<MailpitMessage>(`/api/v1/message/${newest.ID}`);
};

/** The first link in an email whose address contains `path`. */
export const linkIn = ({ HTML }: MailpitMessage, path: string): string => {
    const link = [...HTML.matchAll(/href="([^"]+)"/g)]
        .map(([, href = ""]) => href.replaceAll("&amp;", "&"))
        .find((href) => href.includes(path));

    if (!link) throw new Error(`No link to ${path} in the email`);

    return link;
};
