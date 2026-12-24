import type { Locale, Messages } from "@sportlab/i18n";

declare module "next-intl" {
    interface AppConfig {
        Locale: Locale;
        Messages: Messages;
    }
}
