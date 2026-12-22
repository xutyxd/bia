/** Visible text of an element without the ligatures of its icons (`<s84-icon>delete</s84-icon> Borrar` → `Borrar`) */
export function textOf(element: Element | null | undefined): string {
    if (!element) {
        return '';
    }

    const clone = element.cloneNode(true) as Element;
    clone.querySelectorAll('s84-icon').forEach((icon) => icon.remove());

    return (clone.textContent ?? '').replace(/\s+/g, ' ').trim();
}
