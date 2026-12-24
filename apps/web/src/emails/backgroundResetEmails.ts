import type { PayloadEmailAdapter, SendEmailOptions } from "payload";
import { resetPasswordSubject } from "./resetPassword";
import { LANGUAGES } from "@/utilities/messages";

const resetPasswordSubjects = new Set(
    LANGUAGES.map((language) => resetPasswordSubject(language)),
);

/**
 * Sends password-reset emails in the background so the forgot-password response time, and a
 * mail-provider failure, don't reveal which addresses have an account.
 *
 * Relies on the long-running Node server (Docker), not a serverless function that freezes as
 * soon as the response is sent and would leave the email half-sent.
 */
export const backgroundResetEmails =
    <T>(adapter: PayloadEmailAdapter<T>): PayloadEmailAdapter<T | undefined> =>
    ({ payload }) => {
        const initialized = adapter({ payload });

        return {
            ...initialized,
            sendEmail: (message: SendEmailOptions): Promise<T | undefined> => {
                if (resetPasswordSubjects.has(message.subject ?? "")) {
                    void Promise.resolve()
                        .then(() => initialized.sendEmail(message))
                        .catch((err: unknown) => {
                            payload.logger.error({
                                err,
                                msg: "Could not send the reset-password email",
                            });
                        });

                    return Promise.resolve(undefined);
                }

                return initialized.sendEmail(message);
            },
        };
    };
