import { DEFAULT_LANGUAGE, Language, LANGUAGE_COOKIE, LANGUAGES } from './language.const';

export const isLanguage = (value: unknown): value is Language => LANGUAGES.includes(value as Language);

/** Value of the language cookie in a `Cookie` header (or `document.cookie`) */
function cookieLanguage(cookie: string) {
    const value = cookie
        .split(';')
        .map((part) => part.trim().split('='))
        .find(([name]) => name === LANGUAGE_COOKIE)?.[1];

    return isLanguage(value) ? value : undefined;
}

/** Best language of an `Accept-Language` header (`en-GB,en;q=0.9,es;q=0.8`) that the screens have */
function acceptedLanguage(acceptLanguage: string) {
    return acceptLanguage
        .split(',')
        .map((part, index) => {
            const [tag, ...params] = part.trim().split(';');
            const quality = params.map((param) => param.trim()).find((param) => param.startsWith('q='));

            return { language: tag.split('-')[0].toLowerCase(), quality: quality ? Number(quality.slice(2)) : 1, index };
        })
        .filter(({ language, quality }) => isLanguage(language) && quality > 0)
        .sort((a, b) => b.quality - a.quality || a.index - b.index)
        .map(({ language }) => language as Language)
        .at(0);
}

/** The one the user picked, else the one of the browser, else the default */
export function pickLanguage(cookie?: string | null, acceptLanguage?: string | null): Language {
    return cookieLanguage(cookie ?? '') ?? acceptedLanguage(acceptLanguage ?? '') ?? DEFAULT_LANGUAGE;
}
