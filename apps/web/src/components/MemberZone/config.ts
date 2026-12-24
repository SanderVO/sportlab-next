/** "Plan je gratis proefles" goes to the website's contact page (a Payload page, slug `contact`). */
export const PROEFLES_URL = "/contact";

/**
 * Login photo, from the CDN (design system: Photography › high-five-after-class.jpg). Without one
 * the panel shows the dark glow.
 */
export const LOGIN_PHOTO: { src: string; alt: string } | null = {
    src: "https://cdn.sportlabgroningen.nl/images/images_group-3.jpg",
    alt: "Sporters geven elkaar een high five na de training",
};
