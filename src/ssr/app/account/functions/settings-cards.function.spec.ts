import { getFlow, getFlowNode } from '@mocks/flow.mock';

import { settingsCards } from './settings-cards.function';

const submit = (group: string, name = 'method', value = group) => getFlowNode({ group, name, inputType: 'submit', value });

describe('settingsCards', () => {
    it('should place each group in its tab with its code', () => {
        const nodes = [submit('profile'), submit('password'), submit('passkey', 'passkey_register_trigger')];

        const cards = settingsCards(getFlow({ nodes }));

        expect(cards.map(({ form, code, tab }) => [form.group, code, tab])).toStrictEqual([
            ['profile', 'ID-01', 'profile'],
            ['password', 'KEY-02', 'security'],
            ['passkey', 'PSK-01', 'passkeys'],
        ]);
    });

    it.each([
        ['an authenticator app', [submit('totp', 'totp_unlink', 'true')], { key: 'armed', color: 'primary' }],
        ['no authenticator app', [submit('totp')], { key: 'off', color: 'neutral' }],
        ['backup codes', [submit('lookup_secret', 'lookup_secret_reveal', 'true')], { key: 'armed', color: 'primary' }],
        ['no backup codes', [submit('lookup_secret', 'lookup_secret_regenerate', 'true')], { key: 'off', color: 'neutral' }],
        [
            'two security keys',
            [submit('webauthn', 'webauthn_remove', 'a'), submit('webauthn', 'webauthn_remove', 'b')],
            { key: 'keys', color: 'secondary', count: 2 },
        ],
        ['no linked account', [submit('oidc', 'link', 'github')], { key: 'linked', color: 'neutral', count: 0 }],
    ])('should know the state of %s', (_, nodes, expected) => {
        expect(settingsCards(getFlow({ nodes }))[0].state).toStrictEqual(expected);
    });

    it('should know the group the user just submitted', () => {
        const password = getFlowNode({
            group: 'password',
            name: 'password',
            messages: [{ id: 4000005, type: 'error', text: 'Too short' }],
        });

        const cards = settingsCards(getFlow({ nodes: [submit('profile'), password, submit('password')] }));

        expect(cards.map(({ touched }) => touched)).toStrictEqual([false, true]);
    });
});
