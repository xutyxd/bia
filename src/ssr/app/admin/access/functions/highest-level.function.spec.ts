import { highestLevel } from './highest-level.function';

describe('highestLevel', () => {
    it('should be the one that includes the rest', () => {
        expect(highestLevel(['grant', 'view', 'manage'])).toBe('grant');
        expect(highestLevel(['manage', 'none', undefined, 'view'])).toBe('manage');
    });

    it('should be none without levels', () => {
        expect(highestLevel(['none', undefined])).toBeUndefined();
    });
});
