import { nodemailerAdapter } from "@payloadcms/email-nodemailer";
import { resendAdapter } from "@payloadcms/email-resend";
import type { Config } from "payload";
import { backgroundResetEmails } from "./backgroundResetEmails";
import { withPlainText } from "./plainText";

const resendEmail = () => {
    const apiKey = process.env.RESEND_API_KEY;
    const defaultFromAddress = process.env.EMAIL_FROM_ADDRESS;
    const defaultFromName = process.env.EMAIL_FROM_NAME;

    if (!apiKey || !defaultFromAddress || !defaultFromName) return undefined;

    return backgroundResetEmails(
        withPlainText(
            resendAdapter({ apiKey, defaultFromAddress, defaultFromName }),
        ),
    );
};

/** A local mail catcher such as Mailpit: no login and no encryption. */
const localSmtpEmail = async () => {
    const adapter = await nodemailerAdapter({
        defaultFromAddress:
            process.env.EMAIL_FROM_ADDRESS || "noreply@sportlab.test",
        defaultFromName: process.env.EMAIL_FROM_NAME || "Sportlab Groningen",
        // Don't connect at startup: the app also runs while Mailpit is off.
        skipVerify: true,
        transportOptions: {
            host: process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT || 1025),
            secure: false,
            ignoreTLS: true,
        },
    });

    return backgroundResetEmails(withPlainText(adapter));
};

/**
 * Picks how emails are sent. During development `SMTP_HOST` (Mailpit) wins, so no test email
 * reaches a real inbox. In production a configured Resend always wins, so a stray `SMTP_HOST`
 * can't swallow real emails. With neither, Payload writes emails to the console.
 */
export const createEmailAdapter = (): Config["email"] => {
    const resend = resendEmail();
    const isLive = process.env.NODE_ENV === "production" && resend;

    return process.env.SMTP_HOST && !isLive ? localSmtpEmail() : resend;
};
