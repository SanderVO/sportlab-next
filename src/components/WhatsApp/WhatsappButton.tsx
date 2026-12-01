import { buttonClasses } from "@/components/ui/Button";
import type { Size, Variant } from "@/lib/ui/variants";
import { WhatsApp } from "@/payload-types";
import Link from "next/link";

export const whatsappHref = ({
    phoneNumber,
    textPreFilled,
}: Pick<WhatsApp, "phoneNumber" | "textPreFilled">) =>
    `https://wa.me/${phoneNumber}?text=${encodeURIComponent(textPreFilled)}`;

/**
 * The WhatsApp link behind the header's one orange button ("Gratis proefles",
 * SiteChrome) and the mobile menu's CTA. The label comes from Payload.
 */
export function WhatsappButton({
    phoneNumber,
    textPreFilled,
    buttonText,
    variant = "cta",
    size = "md",
    className,
    label,
}: Pick<WhatsApp, "phoneNumber" | "textPreFilled" | "buttonText"> & {
    variant?: Variant;
    size?: Size;
    className?: string;
    /** Overrides the label from Payload. */
    label?: React.ReactNode;
}) {
    if (!phoneNumber) {
        return null;
    }

    return (
        <Link
            href={whatsappHref({ phoneNumber, textPreFilled })}
            data-gtm="whatsapp-cta"
            data-gtm-event="whatsapp_click"
            data-gtm-phone={phoneNumber}
            className={buttonClasses(variant, size, className)}
            target="_blank"
            rel="noopener noreferrer"
        >
            {label ?? buttonText}
        </Link>
    );
}
