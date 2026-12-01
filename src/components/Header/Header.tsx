import type { Header, Organization, WhatsApp } from "@/payload-types";
import { getCachedGlobal } from "@/utilities/getGlobals";
import Link from "next/link";
import { WhatsappButton } from "../WhatsApp/WhatsappButton";
import HamburgerMenu from "./HamburgerMenu";
import { HeaderNav } from "./HeaderNav";
import { ScrollHeader } from "./ScrollHeader";

/**
 * SiteChrome header: the typeset SPORTLAB wordmark, the nav and the one orange
 * button ("Gratis proefles", the WhatsApp link). Below lg the nav and the
 * button collapse into the "Menu" sheet; the button stays until sm.
 */
export async function Header() {
    const headerData: Header = (await getCachedGlobal("header", 1)) as Header;

    const whatsappData: WhatsApp = (await getCachedGlobal(
        "whatsApp",
        1,
    )) as WhatsApp;

    const organization = (await getCachedGlobal(
        "organization",
        1,
    )) as Organization;

    const navItems = headerData?.navItems || [];

    return (
        <ScrollHeader>
            <div className="hp-wrap flex h-[88px] items-center justify-between gap-6">
                <Link
                    href="/"
                    aria-label="Sportlab Groningen, naar de homepage"
                    className="type-hp-wordmark shrink-0 text-white no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus-ring"
                >
                    SPORTLAB
                </Link>

                <HeaderNav navItems={navItems} />

                <div className="flex items-center gap-3">
                    {whatsappData?.phoneNumber && (
                        <WhatsappButton
                            {...whatsappData}
                            className="max-sm:hidden"
                        />
                    )}

                    <HamburgerMenu
                        navItems={navItems}
                        telephone={organization?.contactPoint?.telephone}
                        cta={
                            whatsappData?.phoneNumber ? (
                                <WhatsappButton
                                    {...whatsappData}
                                    size="lg"
                                    label={
                                        <>
                                            {whatsappData.buttonText}
                                            <span aria-hidden="true">→</span>
                                        </>
                                    }
                                />
                            ) : undefined
                        }
                    />
                </div>
            </div>
        </ScrollHeader>
    );
}
