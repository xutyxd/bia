const MAX_LENGTH = 63;

/** What a person writes as the name Keto keeps: «Soporte técnico» is `soporte-tecnico` */
export function toProfileName(text: string): string {
    return text
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-/, '')
        .slice(0, MAX_LENGTH)
        .replace(/-$/, '');
}
