import { getMe } from '@mocks/identity.mock';

import { displayName } from './display-name.function';

describe('displayName', () => {
    it.each([
        [{ email: 'ada@example.com' }, 'ada@example.com'],
        [{ email: 'ada@example.com', username: 'ada' }, 'ada'],
        [{ username: 'ada', name: {} }, 'ada'],
        [{ username: 'ada', name: { first: 'Ada' } }, 'Ada'],
        [{ username: 'ada', name: { first: 'Ada', last: 'Lovelace' } }, 'Ada Lovelace'],
    ])('should call %j as %s', (traits, expected) => {
        expect(displayName(getMe({ traits }))).toBe(expected);
    });
});
