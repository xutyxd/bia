/** Visible text of an element without the ligatures of its icons (`<ll-icon>delete</ll-icon> Borrar` → `Borrar`) */
export function textOf(element: Element | null | undefined): string {
    if (!element) {
        return '';
    }

    const clone = element.cloneNode(true) as Element;
    clone.querySelectorAll('ll-icon').forEach((icon) => icon.remove());

    return (clone.textContent ?? '').replace(/\s+/g, ' ').trim();
}
