import { identityName } from './identity-name.function';

describe('identityName', () => {
    it.each([
        [{}, 'id'],
        [{ email: 1 }, 'id'],
        [{ username: 'ada' }, 'ada'],
        [{ username: 'ada', email: 'ada@example.com' }, 'ada@example.com'],
    ])('should name %j as %s', (traits, expected) => {
        expect(identityName({ id: 'id', traits })).toBe(expected);
    });
});
