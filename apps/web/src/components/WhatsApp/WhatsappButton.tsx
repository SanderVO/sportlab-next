import type { WhatsApp } from "@/payload-types";
import Link from "next/link";
import { WhatsappIcon } from "../Social/Icons";

export async function WhatsappButton({
    phoneNumber,
    textPreFilled,
    buttonText,
}: WhatsApp) {
    return (
        <>
            {phoneNumber && (
                <Link
                    href={`https://wa.me/${phoneNumber}?text=${encodeURIComponent(
                        textPreFilled,
                    )}`}
                    data-gtm="whatsapp-cta"
                    data-gtm-event="whatsapp_click"
                    data-gtm-phone={phoneNumber}
                    className="relative z-50 ml-auto inline-flex h-9 w-max items-center gap-1.5 rounded-3xl border border-ink/90 bg-whatsapp px-3.5 font-sl-poppins text-[10px] font-semibold uppercase tracking-[0.08em] text-ink transition-colors hover:bg-whatsapp-dark lg:h-11 lg:gap-2 lg:px-5 lg:text-sm"
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    <span aria-hidden="true" className="flex">
                        <WhatsappIcon className="size-3.5 fill-ink lg:size-[18px]" />
                    </span>
                    <span>{buttonText}</span>
                </Link>
            )}
        </>
    );
}
