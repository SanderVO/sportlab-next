import type { Event, Organization } from "@/payload-types";

type PostalAddress = {
    streetAddress?: string | null;
    postalCode?: string | null;
    addressLocality?: string | null;
    addressCountry?: string | null;
};

type EventPlace = {
    name: string;
    address: PostalAddress | null;
};

const hasAddress = (address?: PostalAddress | null): boolean =>
    [
        address?.streetAddress,
        address?.postalCode,
        address?.addressLocality,
    ].some((value) => value?.trim());

/** "Straat 1, 9711 AB Groningen", without the parts that are empty. */
export const formatAddress = (address?: PostalAddress | null): string => {
    const city = [address?.postalCode?.trim(), address?.addressLocality?.trim()]
        .filter(Boolean)
        .join(" ");

    return [address?.streetAddress?.trim(), city].filter(Boolean).join(", ");
};

/** Where an event takes place. Without an address of its own that is Sportlab's address. */
export const eventPlace = (
    event: Pick<Event, "location" | "address">,
    organization: Pick<Organization, "name" | "address"> | null,
): EventPlace => {
    const name =
        event.location?.trim() || organization?.name || "Sportlab Groningen";

    if (event.address && hasAddress(event.address)) {
        // The admin only asks for a Dutch address.
        return { name, address: { ...event.address, addressCountry: "NL" } };
    }

    return {
        name,
        address: hasAddress(organization?.address)
            ? (organization?.address ?? null)
            : null,
    };
};

/** The location and address entered for the event itself, on one line; null when both are empty. */
export const eventOwnPlace = (
    event: Pick<Event, "location" | "address">,
): string | null =>
    [event.location?.trim(), formatAddress(event.address)]
        .filter(Boolean)
        .join(", ") || null;
