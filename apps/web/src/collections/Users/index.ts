import { isAdmin, userHasAdminAccess } from "@/access/admin";
import {
    resetPasswordEmail,
    resetPasswordSubject,
} from "@/emails/resetPassword";
import { loadEmailFooter } from "@/emails/footer";
import { defaultLexical } from "@/fields/defaultLexical";
import { getServerSideURL } from "@/utilities/getURL";
import { languageOf } from "@/utilities/messages";
import {
    slugField,
    type Access,
    type AccessResult,
    type CollectionConfig,
    type Field,
    type FieldAccess,
    type Where,
} from "payload";
import type { User } from "../../payload-types";
import {
    endSessionsOnDeactivation,
    hideInactiveSessions,
    refuseInactiveLogin,
} from "./hooks/blockInactiveUsers";
import { deleteRelatedRecords } from "@/hooks/deleteRelatedRecords";
import {
    disableKeysOnDeactivation,
    disableKeysOnNewPassword,
    notePasswordChange,
} from "./hooks/disableMcpKeys";
import {
    forgetSuccessfulLogin,
    limitAuthAttempts,
} from "./hooks/limitAuthAttempts";
import { releaseResetConnection } from "./hooks/releaseResetConnection";
import { requireCurrentPassword } from "./hooks/requireCurrentPassword";
import { requirePasswordLength } from "./hooks/requirePasswordLength";
import { revalidateUser } from "./hooks/revalidateUser";
import {
    hideExpiredStaffSessions,
    MEMBER_SESSION_SECONDS,
    shortStaffSessions,
} from "./hooks/shortStaffSessions";
import { uniformLoginFailure } from "./hooks/uniformLoginFailure";
import { RolesEnum } from "./roles";

export { RolesEnum };

const hasStaffRole = (user: User | null | undefined): boolean => {
    const roles = Array.isArray(user?.roles) ? user.roles : [];

    return (
        roles.includes(RolesEnum.ADMIN) ||
        roles.includes(RolesEnum.EDITOR) ||
        roles.includes(RolesEnum.COACH)
    );
};

// Anonymous visitors only see coach profiles; staff see everyone; members see coaches and themselves.
const readUsers: Access = ({ req }): AccessResult => {
    const user = req.user as User | null;

    if (hasStaffRole(user)) return true;

    if (user?.id) {
        const where: Where = {
            or: [{ isCoach: { equals: true } }, { id: { equals: user.id } }],
        };

        return where;
    }

    return { isCoach: { equals: true } };
};

// Admins manage all accounts; everyone else may only update their own record (see restrictUpdatesToAdmins).
const updateUsers: Access = async ({ req }) => {
    const user = req.user as User | null;

    if (!user?.id) return false;

    if (await userHasAdminAccess({ payload: req.payload, req, user })) {
        return true;
    }

    return { id: { equals: user.id } };
};

// req.user is loaded from the database on every request, so its roles are current.
const adminOnlyFieldUpdate: FieldAccess = ({ req }) => {
    const roles = (req.user as User | null)?.roles;

    return Array.isArray(roles) && roles.includes(RolesEnum.ADMIN);
};

// Fields that non-admins may update on their own account (the password is managed by auth).
const SELF_EDITABLE_FIELDS = new Set(["avatar", "language"]);

/** Makes every named field read-only for non-admins, except SELF_EDITABLE_FIELDS. */
const restrictUpdatesToAdmins = (fields: Field[]): Field[] =>
    fields.map((field) => {
        if (!("name" in field) || !field.name) {
            return "fields" in field && Array.isArray(field.fields)
                ? ({
                      ...field,
                      fields: restrictUpdatesToAdmins(field.fields),
                  } as Field)
                : field;
        }

        if (SELF_EDITABLE_FIELDS.has(field.name)) return field;

        return {
            ...field,
            access: {
                update: adminOnlyFieldUpdate,
                ...("access" in field ? field.access : undefined),
            },
        } as Field;
    });

// Email addresses are personal data: only staff and the account owner may read them.
const readEmail: FieldAccess = ({ req, id }) => {
    const user = req.user as User | null;

    if (!user) return false;

    return hasStaffRole(user) || String(user.id) === String(id);
};

export const Users: CollectionConfig = {
    slug: "users",
    auth: {
        // 30 days, so members can choose "Ingelogd blijven" in the member zone. Without it the
        // member-zone login sets a session cookie instead (see src/actions/MemberAuthActions.ts).
        // The shortStaffSessions hook limits admins to 2 hours, and coaches and editors to 12.
        tokenExpiration: MEMBER_SESSION_SECONDS,
        // Payload's default is not Secure. Development runs on plain http.
        cookies: {
            sameSite: "Lax",
            secure: process.env.NODE_ENV === "production",
        },
        forgotPassword: {
            generateEmailSubject: (args) =>
                resetPasswordSubject(languageOf(args?.user)),
            generateEmailHTML: async (args) =>
                resetPasswordEmail({
                    url: `${getServerSideURL()}/reset-password?token=${args?.token}`,
                    firstName: args?.user?.firstName,
                    language: languageOf(args?.user),
                    footer: await loadEmailFooter(args?.req?.payload),
                }),
        },
    },
    labels: {
        singular: { en: "User", nl: "Gebruiker" },
        plural: { en: "Users", nl: "Gebruikers" },
    },
    defaultPopulate: {
        name: true,
        slug: true,
        meta: {
            image: true,
            title: true,
            description: true,
        },
    },
    // Whoever calls this first on an empty database becomes an admin. In production that's only
    // allowed while ALLOW_FIRST_USER_REGISTRATION is set; this replaces Payload's own endpoint.
    endpoints:
        process.env.NODE_ENV !== "production" ||
        process.env.ALLOW_FIRST_USER_REGISTRATION === "true"
            ? []
            : [
                  {
                      path: "/first-register",
                      method: "post",
                      handler: () =>
                          Response.json(
                              {
                                  errors: [
                                      {
                                          message:
                                              "Set ALLOW_FIRST_USER_REGISTRATION=true to create the first user.",
                                      },
                                  ],
                              },
                              { status: 403 },
                          ),
                  },
              ],
    timestamps: true,
    hooks: {
        beforeOperation: [
            limitAuthAttempts,
            releaseResetConnection,
            uniformLoginFailure,
            requirePasswordLength,
            requireCurrentPassword,
            notePasswordChange,
        ],
        beforeLogin: [refuseInactiveLogin],
        afterRead: [hideInactiveSessions, hideExpiredStaffSessions],
        afterChange: [disableKeysOnDeactivation, revalidateUser],
        afterOperation: [
            shortStaffSessions,
            forgetSuccessfulLogin,
            disableKeysOnNewPassword,
        ],
        beforeDelete: [
            deleteRelatedRecords("credit-adjustments"),
            deleteRelatedRecords("subscriptions"),
            deleteRelatedRecords("health-measurements"),
            deleteRelatedRecords("lesson-exercise-tracking"),
            deleteRelatedRecords("lesson-enrollments"),
            deleteRelatedRecords("program-enrollments"),
            deleteRelatedRecords("event-registrations"),
            deleteRelatedRecords("coach-notes", "member"),
        ],
        beforeValidate: [
            // `name` is the full name, derived from firstName + lastName so sorting, titles and
            // existing readers keep working.
            ({ data, originalDoc }) => {
                if (!data) return data;

                if ("firstName" in data || "lastName" in data) {
                    const firstName =
                        "firstName" in data
                            ? data.firstName
                            : originalDoc?.firstName;
                    const lastName =
                        "lastName" in data
                            ? data.lastName
                            : originalDoc?.lastName;

                    data.name =
                        [firstName, lastName]
                            .map((part) =>
                                typeof part === "string" ? part.trim() : "",
                            )
                            .filter(Boolean)
                            .join(" ") || null;
                }

                return data;
            },
            ({ data }) => {
                if (data && !data.slug && data.name) {
                    data.slug = data.name
                        .toLowerCase()
                        .replace(/\s+/g, "-")
                        .replace(/[^a-z0-9-]/g, "");
                }
                return data;
            },
        ],
        beforeChange: [
            endSessionsOnDeactivation,
            ({ data }) => {
                if (data?.roles !== undefined) {
                    data.isCoach = Array.isArray(data.roles)
                        ? data.roles.includes(RolesEnum.COACH)
                        : false;
                }
                return data;
            },
        ],
    },
    admin: {
        defaultColumns: ["avatar", "name", "email"],
        useAsTitle: "name",
    },
    access: {
        admin: async ({ req }) => {
            const user = req?.user as User | null;

            if (!user?.id) {
                return false;
            }

            const jwtRoles = Array.isArray(user.roles) ? user.roles : [];

            if (
                jwtRoles.includes(RolesEnum.ADMIN) ||
                jwtRoles.includes(RolesEnum.EDITOR) ||
                jwtRoles.includes(RolesEnum.COACH)
            ) {
                return true;
            }

            // Fallback for cases where roles are missing from JWT but present in DB.
            const freshUser = (await req.payload.findByID({
                id: user.id,
                collection: "users",
                depth: 0,
                overrideAccess: true,
            })) as User | null;

            const roles = Array.isArray(freshUser?.roles)
                ? freshUser.roles
                : [];

            return (
                roles.includes(RolesEnum.ADMIN) ||
                roles.includes(RolesEnum.EDITOR) ||
                roles.includes(RolesEnum.COACH)
            );
        },
        create: isAdmin,
        delete: isAdmin,
        // Payload's default lets every member lift the login lock of any account.
        unlock: isAdmin,
        read: readUsers,
        update: updateUsers,
    },
    fields: restrictUpdatesToAdmins([
        {
            name: "email",
            type: "email",
            required: true,
            unique: true,
            index: true,
            label: { en: "Email", nl: "E-mail" },
            access: {
                read: readEmail,
            },
        },
        {
            label: { en: "First name", nl: "Voornaam" },
            name: "firstName",
            type: "text",
        },
        {
            label: { en: "Last name", nl: "Achternaam" },
            name: "lastName",
            type: "text",
        },
        {
            label: { en: "Name", nl: "Naam" },
            name: "name",
            type: "text",
            admin: {
                hidden: true,
                readOnly: true,
            },
        },
        slugField({
            required: false,
            useAsSlug: "name",
            overrides: (defaultField) => {
                defaultField.fields[1].admin = {
                    condition: (_, siblingData) => {
                        return !!siblingData?.roles?.includes(RolesEnum.COACH);
                    },
                    description: {
                        en: "The slug is automatically generated from the name, but can be adjusted here.",
                        nl: "De slug wordt automatisch gegenereerd op basis van de naam, maar kan hier aangepast worden.",
                    },
                };

                return defaultField;
            },
        }),
        {
            label: { en: "Status", nl: "Status" },
            name: "status",
            type: "select",
            defaultValue: "active",
            required: true,
            access: {
                create: adminOnlyFieldUpdate,
                update: adminOnlyFieldUpdate,
            },
            options: [
                {
                    label: { en: "Active", nl: "Actief" },
                    value: "active",
                },
                {
                    label: { en: "Inactive", nl: "Inactief" },
                    value: "inactive",
                },
            ],
        },
        {
            label: { en: "Language", nl: "Taal" },
            name: "language",
            type: "select",
            defaultValue: "nl",
            required: true,
            options: [
                { label: "Nederlands", value: "nl" },
                { label: "English", value: "en" },
            ],
            admin: {
                description: {
                    en: "The language of emails and messages sent to this user. The language chosen in the CMS only applies to the CMS itself.",
                    nl: "De taal van e-mails en berichten voor deze gebruiker. De taal die je in het CMS kiest, geldt alleen voor het CMS zelf.",
                },
            },
        },
        {
            label: { en: "Roles", nl: "Rollen" },
            name: "roles",
            type: "select",
            hasMany: true,
            defaultValue: "user",
            saveToJWT: true,
            required: true,
            access: {
                read: ({ req }) => {
                    // Only authenticated users can see roles
                    return !!req?.user;
                },
                create: adminOnlyFieldUpdate,
                update: adminOnlyFieldUpdate,
            },
            options: [
                { label: { en: "Admin", nl: "Admin" }, value: RolesEnum.ADMIN },
                {
                    label: { en: "Content Manager", nl: "Content Manager" },
                    value: RolesEnum.EDITOR,
                },
                { label: { en: "Member", nl: "Lid" }, value: RolesEnum.USER },
                { label: { en: "Coach", nl: "Coach" }, value: RolesEnum.COACH },
            ],
        },
        {
            name: "isCoach",
            type: "checkbox",
            defaultValue: false,
            admin: {
                hidden: true,
            },
        },
        {
            label: { en: "Photo", nl: "Foto" },
            name: "avatar",
            type: "upload",
            relationTo: "media",
            required: false,
        },
        {
            label: { en: "Stripe customer ID", nl: "Stripe-klant-ID" },
            name: "stripeCustomerId",
            type: "text",
            required: false,
            index: true,
            access: {
                read: adminOnlyFieldUpdate,
                create: adminOnlyFieldUpdate,
                update: adminOnlyFieldUpdate,
            },
            admin: {
                position: "sidebar",
                description: {
                    en: "Stripe customer ID (cus_...). Used to match subscriptions and invoices to this member.",
                    nl: "Stripe-klant-ID (cus_...). Hiermee worden abonnementen en facturen aan dit lid gekoppeld.",
                },
            },
        },
        {
            label: { en: "Subscriptions", nl: "Abonnementen" },
            name: "subscriptions",
            type: "join",
            collection: "subscriptions",
            on: "user",
            defaultSort: "-createdAt",
            admin: {
                allowCreate: false,
                defaultColumns: ["plan", "status", "currentPeriodEnd"],
                description: {
                    en: "Subscriptions linked to this member. Create them from the Subscriptions collection.",
                    nl: "Abonnementen van dit lid. Maak ze aan via de collectie Abonnementen.",
                },
            },
        },
        {
            label: { en: "Subtitle", nl: "Ondertitel" },
            name: "subtitle",
            type: "text",
            required: false,
            admin: {
                description: {
                    en: "Member role at Sportlab in one sentence.",
                    nl: "Rol van het lid bij sportlab in 1 zin",
                },
            },
        },
        {
            label: { en: "About", nl: "Over" },
            name: "about",
            type: "textarea",
            required: false,
            admin: {
                description: {
                    en: "Background description of the member.",
                    nl: "Achtergrond beschrijving van het lid",
                },
                rows: 4,
            },
        },
        {
            label: { en: "Position", nl: "Positie" },
            name: "position",
            type: "number",
            admin: {
                description: {
                    en: "Set the order in team overview lists (lower number = higher in list).",
                    nl: "Bepaal de volgorde in team overzichten (lager nummer = hoger in lijst)",
                },
                condition: (_, siblingData) => {
                    return !!siblingData?.roles?.includes(RolesEnum.COACH);
                },
            },
        },
        {
            label: { en: "Content", nl: "Content" },
            name: "content",
            type: "richText",
            editor: defaultLexical,
            required: false,
            admin: {
                description: {
                    en: "Page content for the coach profile page.",
                    nl: "Pagina content voor de profielpagina van coaches",
                },
                condition: (_, siblingData) => {
                    return !!siblingData?.roles?.includes(RolesEnum.COACH);
                },
            },
        },
    ]),
};
