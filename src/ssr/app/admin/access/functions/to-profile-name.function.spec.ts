import { toProfileName } from './to-profile-name.function';

describe('toProfileName', () => {
    it.each([
        ['Soporte técnico', 'soporte-tecnico'],
        ['  Nivel 1 / Año ', 'nivel-1-ano'],
        ['---', ''],
        ['a'.repeat(80), 'a'.repeat(63)],
        [`${'a'.repeat(62)} b`, 'a'.repeat(62)],
    ])('should write %j as %j', (text, expected) => {
        expect(toProfileName(text)).toBe(expected);
    });
});
