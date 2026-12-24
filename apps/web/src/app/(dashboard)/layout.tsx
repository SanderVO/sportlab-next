import { Anton, Archivo, Bebas_Neue, Poppins } from "next/font/google";
import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import React from "react";

import "./member-zone.css";

const anton = Anton({
    subsets: ["latin"],
    weight: ["400"],
    variable: "--font-anton",
    display: "swap",
});

const poppins = Poppins({
    subsets: ["latin"],
    weight: ["400", "500", "600", "700"],
    variable: "--font-poppins",
    display: "swap",
});

const archivo = Archivo({
    subsets: ["latin"],
    weight: ["700", "800"],
    variable: "--font-archivo",
    display: "swap",
});

// Only for the SPORTLAB wordmark.
const bebasNeue = Bebas_Neue({
    subsets: ["latin"],
    weight: ["400"],
    variable: "--font-bebas",
    display: "swap",
});

// Login and member zone: keep out of search results. Not disallowed in
// robots.txt, so crawlers can still read this noindex.
export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations("common");

    return {
        title: { default: t("memberZone"), template: "%s · Sportlab" },
        robots: { index: false, follow: false },
    };
}

export default async function DashboardRootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html
            lang={await getLocale()}
            className={`${anton.variable} ${poppins.variable} ${archivo.variable} ${bebasNeue.variable}`}
            suppressHydrationWarning
        >
            <head>
                <link
                    rel="icon"
                    href="https://cdn.sportlabgroningen.nl/images/favicon.ico"
                    sizes="any"
                />
            </head>

            <body>
                <NextIntlClientProvider>{children}</NextIntlClientProvider>
            </body>
        </html>
    );
}
