import { changedFields } from './changed-fields.function';

describe('changedFields', () => {
    it('should name what was changed, added and removed', () => {
        const before = { same: [1], changed: ['a'], removed: 1, updatedAt: 'before' };
        const after = { same: [1], changed: ['b'], added: 1, updatedAt: 'after' };

        expect(changedFields(before, after)).toBe('added,changed,removed');
    });
});
