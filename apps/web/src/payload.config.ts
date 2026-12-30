import { postgresAdapter } from "@payloadcms/db-postgres";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { s3Storage } from "@payloadcms/storage-s3";
import { en as baseEn } from "@payloadcms/translations/languages/en";
import { nl as baseNl } from "@payloadcms/translations/languages/nl";
import path from "path";
import {
    buildConfig,
    type ClientUser,
    type CollectionConfig,
    type GlobalConfig,
} from "payload";
import sharp from "sharp";
import { fileURLToPath } from "url";
import { userHasAdminAccess } from "./access/admin";
import { isCoachOnlyAdminUser } from "./access/isCoachOnlyAdminUser";
import { CoachNotes } from "./collections/CoachNotes";
import { CreditAdjustments } from "./collections/CreditAdjustments";
import { Documents } from "./collections/Documents";
import { EventRegistrations } from "./collections/EventRegistrations";
import { Events } from "./collections/Events";
import { Exercises } from "./collections/Exercises";
import { HealthMeasurements } from "./collections/HealthMeasurements";
import { LessonEnrollments } from "./collections/LessonEnrollments";
import { LessonExerciseTracking } from "./collections/LessonExerciseTracking";
import { LessonTemplates } from "./collections/LessonTemplates";
import { Lessons } from "./collections/Lessons";
import { Media } from "./collections/Media";
import { Pages } from "./collections/Pages";
import { Posts } from "./collections/Posts";
import { ProgramEnrollments } from "./collections/ProgramEnrollments";
import { Programs } from "./collections/Programs";
import { SubscriptionPlanPrices } from "./collections/SubscriptionPlanPrices";
import { SubscriptionPlans } from "./collections/SubscriptionPlans";
import { Subscriptions } from "./collections/Subscriptions";
import { Users } from "./collections/Users";
import { hideLockedAccount } from "./collections/Users/hooks/uniformLoginFailure";
import { createEmailAdapter } from "./emails/emailAdapter";
import { Footer } from "./components/Footer/config";
import { Header } from "./components/Header/config";
import { Organization } from "./components/Organization/config";
import { TvAccess } from "./components/TvAccess/config";
import { WhatsApp } from "./components/WhatsApp/config";
import { migrations } from "./migrations-postgres";
import { plugins } from "./plugins";
import { isValidCronSecret } from "./utilities/cronSecret";
import { getServerSideURL } from "./utilities/getURL";

const nl = {
    ...baseNl,
    translations: {
        ...baseNl.translations,
        general: {
            ...baseNl.translations.general,
            lock: "Vergrendelen",
            unlock: "Ontgrendelen",
        },
    },
};

const en = {
    ...baseEn,
    translations: {
        ...baseEn.translations,
        general: {
            ...baseEn.translations.general,
            lock: "Lock",
            unlock: "Unlock",
        },
    },
};

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

const r2PublicURL = process.env.R2_PUBLIC_URL?.replace(/\/$/, "");
const r2ImagesPrefix = process.env.R2_IMAGES_PREFIX || "images/";
const r2DocumentsPrefix = process.env.R2_DOCUMENTS_PREFIX || "documents/";
const r2Prefix = (prefix: string | undefined, filename: string) =>
    [prefix?.replace(/^\/+|\/+$/g, ""), filename].filter(Boolean).join("/");

const r2StoragePlugin = s3Storage({
    enabled: Boolean(
        process.env.R2_BUCKET &&
        process.env.R2_ENDPOINT &&
        r2PublicURL &&
        process.env.R2_ACCESS_KEY_ID &&
        process.env.R2_SECRET_ACCESS_KEY,
    ),
    // Keep the prefix and _objectKey fields without R2 too, so types and migrations are the same
    // in every environment.
    alwaysInsertFields: true,
    bucket: process.env.R2_BUCKET || "",
    config: {
        credentials: {
            accessKeyId: process.env.R2_ACCESS_KEY_ID || "",
            secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || "",
        },
        region: "auto",
        endpoint: process.env.R2_ENDPOINT,
        forcePathStyle: true,
    },
    collections: {
        media: {
            prefix: r2ImagesPrefix,
            disablePayloadAccessControl: true,
            generateFileURL: ({ filename, prefix }) =>
                `${r2PublicURL}/${r2Prefix(prefix, filename)}`,
        },
        documents: {
            prefix: r2DocumentsPrefix,
            disablePayloadAccessControl: true,
            generateFileURL: ({ filename, prefix }) =>
                `${r2PublicURL}/${r2Prefix(prefix, filename)}`,
        },
    },
});

const payloadSecret = process.env.PAYLOAD_SECRET;

// Without a real secret anyone could forge login tokens, so never fall back at runtime in
// production. `next build` has no runtime secrets (the Docker build passes none), so skip it there.
if (
    !payloadSecret &&
    process.env.NODE_ENV === "production" &&
    process.env.NEXT_PHASE !== "phase-production-build"
) {
    throw new Error("PAYLOAD_SECRET must be set in production");
}

const coachAccessibleCollections = new Set([
    "lessons",
    "exercises",
    "events",
    "event-registrations",
    "programs",
    "credit-adjustments",
]);

const withCoachCollectionVisibility = <T extends CollectionConfig>(
    collection: T,
): T => {
    const existingHidden = collection.admin?.hidden;

    return {
        ...collection,
        admin: {
            ...collection.admin,
            hidden: ({ user }: { user: ClientUser }) => {
                const alreadyHidden =
                    typeof existingHidden === "function"
                        ? existingHidden({ user })
                        : existingHidden;

                return (
                    Boolean(alreadyHidden) ||
                    (isCoachOnlyAdminUser(user) &&
                        !coachAccessibleCollections.has(collection.slug))
                );
            },
        },
    } as T;
};

const withCoachGlobalVisibility = <T extends GlobalConfig>(global: T): T => {
    return {
        ...global,
        admin: {
            ...global.admin,
            hidden: ({ user }: { user: ClientUser }) =>
                isCoachOnlyAdminUser(user),
        },
    } as T;
};

// Exact string match against the request Origin, so strip stray whitespace and trailing slashes.
const allowedOrigins = [getServerSideURL()]
    .map((url) => url.trim().replace(/\/+$/, ""))
    .filter(Boolean);

export default buildConfig({
    admin: {
        user: Users.slug,
        importMap: {
            baseDir: path.resolve(dirname),
        },
        livePreview: {
            breakpoints: [
                {
                    label: "Mobile",
                    name: "mobile",
                    width: 375,
                    height: 667,
                },
                {
                    label: "Tablet",
                    name: "tablet",
                    width: 768,
                    height: 1024,
                },
                {
                    label: "Desktop",
                    name: "desktop",
                    width: 1440,
                    height: 900,
                },
            ],
        },
        components: {
            graphics: {
                Logo: "./components/Logo/Logo",
            },
        },
    },
    email: createEmailAdapter(),
    // The host calls /api/payload-jobs/run every minute to publish what is scheduled (see README).
    // No `autoRun`: outside a request, Next.js can't refresh the cached pages.
    jobs: {
        access: {
            run: ({ req }) =>
                isValidCronSecret(req.headers.get("authorization")) ||
                userHasAdminAccess({
                    payload: req.payload,
                    req,
                    user: req.user,
                }),
        },
    },
    collections: [
        withCoachCollectionVisibility(Users),
        withCoachCollectionVisibility(Media),
        withCoachCollectionVisibility(Documents),
        withCoachCollectionVisibility(Pages),
        withCoachCollectionVisibility(Posts),
        withCoachCollectionVisibility(Lessons),
        withCoachCollectionVisibility(LessonTemplates),
        withCoachCollectionVisibility(Events),
        withCoachCollectionVisibility(Exercises),
        withCoachCollectionVisibility(Programs),
        withCoachCollectionVisibility(SubscriptionPlans),
        withCoachCollectionVisibility(SubscriptionPlanPrices),
        withCoachCollectionVisibility(Subscriptions),
        withCoachCollectionVisibility(CreditAdjustments),
        withCoachCollectionVisibility(LessonEnrollments),
        withCoachCollectionVisibility(LessonExerciseTracking),
        withCoachCollectionVisibility(ProgramEnrollments),
        withCoachCollectionVisibility(EventRegistrations),
        withCoachCollectionVisibility(HealthMeasurements),
        withCoachCollectionVisibility(CoachNotes),
    ],
    globals: [
        withCoachGlobalVisibility(Header),
        withCoachGlobalVisibility(Footer),
        withCoachGlobalVisibility(WhatsApp),
        withCoachGlobalVisibility(Organization),
        TvAccess,
    ],
    hooks: {
        afterError: [hideLockedAccount],
    },
    cors: allowedOrigins,
    csrf: allowedOrigins,
    editor: lexicalEditor(),
    secret: payloadSecret || "ignore",
    sharp,
    typescript: {
        outputFile: path.resolve(dirname, "payload-types.ts"),
    },
    db: postgresAdapter({
        allowIDOnCreate: true,
        pool: {
            connectionString: process.env.DATABASE_URL,
            // By default a request waits forever for a free connection. Failing instead gives the
            // connections it holds back, so a burst of requests can't lock up the site for good.
            connectionTimeoutMillis: 10_000,
        },
        migrationDir: path.resolve(dirname, "migrations-postgres"),
        prodMigrations: migrations,
    }),
    plugins: [...plugins, r2StoragePlugin],
    i18n: {
        supportedLanguages: { nl, en },
        fallbackLanguage: "en",
    },
    upload: {
        limits: {
            fileSize: 5000000, // 5mb
        },
    },
});
