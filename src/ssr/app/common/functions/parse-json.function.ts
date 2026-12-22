/** Object written as JSON in a textarea: undefined when empty, an error when it is not an object */
export function parseJsonObject(text: string): Record<string, unknown> | undefined {
    if (!text.trim()) {
        return undefined;
    }

    const value: unknown = JSON.parse(text);

    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new SyntaxError('Not an object');
    }

    return value as Record<string, unknown>;
}
