import { withPayload } from "@payloadcms/next/withPayload";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { fileURLToPath } from "node:url";

// A strict script/style CSP would break GTM, Turnstile and the Payload admin, so only
// framing is restricted. The admin live preview embeds the site from the same origin.
const securityHeaders = [
    {
        key: "Strict-Transport-Security",
        value: "max-age=63072000; includeSubDomains",
    },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=(), payment=()",
    },
    { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
];

const nextConfig: NextConfig = {
    cacheComponents: false,
    poweredByHeader: false,
    output: "standalone",
    // Monorepo: trace from the repo root so workspace packages end up in the standalone build.
    outputFileTracingRoot: fileURLToPath(new URL("../../", import.meta.url)),
    // A workspace package that is plain TypeScript source.
    transpilePackages: ["@sportlab/i18n"],
    trailingSlash: false,
    experimental: {
        serverActions: {
            bodySizeLimit: "5mb",
        },
    },
    images: {
        remotePatterns: [
            new URL("https://sportlabgroningen.nl/**"),
            new URL("https://cdn.sportlabgroningen.nl/**"),
        ],
        loader: "custom",
        loaderFile: "./src/utilities/imageLoader.ts",
        deviceSizes: [320, 480, 640, 768, 1080, 1366, 1920],
        qualities: [75, 85, 100],
        minimumCacheTTL: 31536000,
    },
    headers: async () => {
        return [
            {
                source: "/(.*)",
                headers: securityHeaders,
            },
        ];
    },
    redirects: async () => {
        return [
            {
                source: "/semi-private-personal-training",
                destination: "/personal-training",
                permanent: true,
            },
            {
                source: "/box-burn",
                destination: "/small-group-training",
                permanent: true,
            },
            {
                source: "/crosstraining",
                destination: "/small-group-training",
                permanent: true,
            },
            {
                source: "/power-hiit",
                destination: "/small-group-training",
                permanent: true,
            },
            {
                source: "/groepstrainingen",
                destination: "/small-group-training",
                permanent: true,
            },
            {
                source: "/samen-sporten",
                destination: "/small-group-training",
                permanent: true,
            },
            // "Over ons" lives at /team now; keep old links working.
            {
                source: "/sfeerimpressie",
                destination: "/team",
                permanent: true,
            },
            {
                source: "/over-ons",
                destination: "/team",
                permanent: true,
            },
            {
                source: "/rooster",
                destination: "/",
                permanent: true,
            },
            {
                source: "/blog/:path*",
                destination: "/",
                permanent: true,
            },
            {
                source: "/wishlist",
                destination: "/",
                permanent: true,
            },
        ];
    },
};

// Only the member zone (`src/app/(dashboard)`) uses next-intl.
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const payloadNextConfig = withPayload(withNextIntl(nextConfig));
export default payloadNextConfig;
