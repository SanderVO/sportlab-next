/** "Plan je gratis proefles" goes to the website's contact page (a Payload page, slug `contact`). */
export const PROEFLES_URL = "/contact";

/**
 * Login photo, from the CDN (design system: Photography › high-five-after-class.jpg). Without one
 * the panel shows the dark glow.
 */
export const LOGIN_PHOTO: string | null =
    "https://cdn.sportlabgroningen.nl/images/images_group-3.jpg";

/**
 * Photo in the hero for new members, from the CDN (design system: Photography ›
 * coaching-dumbbell-row.jpg, not on the CDN yet). Without one the hero shows the dark glow.
 */
export const START_PHOTO: string | null = "https://cdn.sportlabgroningen.nl/images/sportlab-hero.jpg";

/** For a lesson, event or program without an image: the dark glow (Assets › Fallbacks). */
export const FALLBACK_IMAGE_URL =
    "https://cdn.sportlabgroningen.nl/images/lesson-fallback.webp";
