import { pickLanguage } from './pick-language.function';

describe('pickLanguage', () => {
    it.each([
        ['nothing', undefined, undefined, 'es'],
        ['the cookie', 'a=1; bia-lang=en', 'es-ES', 'en'],
        ['an unknown cookie value', 'bia-lang=fr', 'en-US,en;q=0.9', 'en'],
        ['the first language of the browser', '', 'en-GB,en;q=0.9,es;q=0.8', 'en'],
        ['the best quality', null, 'fr;q=1,es;q=0.5,en;q=0.7', 'en'],
        ['the order with the same quality', null, 'de, es, en', 'es'],
        ['languages without screens', null, 'fr-FR,de', 'es'],
        ['a language the browser refuses', null, 'en;q=0,es;q=0.1', 'es'],
    ])('should use %s', (_, cookie, acceptLanguage, expected) => {
        expect(pickLanguage(cookie, acceptLanguage)).toBe(expected);
    });
});
