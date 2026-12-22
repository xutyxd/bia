/** Languages of the screens. The first one is the default */
export const LANGUAGES = ['es', 'en'] as const;

export type Language = (typeof LANGUAGES)[number];

export const DEFAULT_LANGUAGE: Language = LANGUAGES[0];

/** Cookie that keeps the language the user picked. Without it, the one of the browser */
export const LANGUAGE_COOKIE = 'bia-lang';

/** Query param that changes the language (links of the selector, which work without JavaScript) */
export const LANGUAGE_PARAM = 'lang';
