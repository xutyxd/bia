/** Names of what changed between two versions of something. Without the values, which can be personal data */
export function changedFields(before: object, after: object) {
    const [old, current] = [before, after] as Record<string, unknown>[];
    const names = new Set([...Object.keys(old), ...Object.keys(current)]);

    return [...names]
        .filter((name) => name !== 'updatedAt' && JSON.stringify(old[name]) !== JSON.stringify(current[name]))
        .sort()
        .join(',');
}
