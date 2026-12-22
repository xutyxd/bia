import { getFlow, getFlowNode } from '@mocks/flow.mock';

import { flowForm, isDestructive, isTrigger, registrationStep, settingsForms } from './flow-forms.function';

const csrf = getFlowNode({ name: 'csrf_token', inputType: 'hidden' });
const submit = (group: string, name = 'method', value = group) =>
    getFlowNode({ group, name, inputType: 'submit', value });

describe('flowForm', () => {
    it('should split fields and the main submit', () => {
        const password = getFlowNode({ group: 'password', name: 'password', inputType: 'password' });
        const nodes = [csrf, password, submit('password')];

        const form = flowForm(getFlow({ nodes }));

        expect(form).toStrictEqual({
            group: 'default',
            fields: [csrf, password],
            primary: [submit('password')],
            alternatives: [],
            providers: [],
            secondary: [],
        });
    });

    it('should prefer the password and leave the other methods as alternatives', () => {
        const trigger = getFlowNode({
            group: 'passkey',
            name: 'passkey_login_trigger',
            inputType: 'button',
            onclickTrigger: 'oryPasskeyLogin',
        });
        const nodes = [csrf, submit('code'), submit('password'), trigger];

        const { primary, alternatives } = flowForm(getFlow({ nodes }));

        expect(primary).toStrictEqual([submit('password')]);
        expect(alternatives).toStrictEqual([submit('code'), trigger]);
        expect(isTrigger(trigger)).toBe(true);
    });

    it('should keep providers and small actions apart', () => {
        const github = submit('oidc', 'provider', 'github');
        const resend = submit('code', 'resend', 'code');
        const nodes = [resend, submit('code'), github];

        const { primary, providers, secondary } = flowForm(getFlow({ nodes }));

        expect(primary).toStrictEqual([submit('code')]);
        expect(providers).toStrictEqual([github]);
        expect(secondary).toStrictEqual([resend]);
    });
});

describe('flowForm without a method button', () => {
    it('should make the first action the main one', () => {
        const reveal = submit('lookup_secret', 'lookup_secret_reveal', 'true');
        const disable = submit('lookup_secret', 'lookup_secret_disable', 'true');

        const { primary, secondary } = flowForm(getFlow({ nodes: [reveal, disable] }));

        expect(primary).toStrictEqual([reveal]);
        expect(secondary).toStrictEqual([disable]);
        expect(isDestructive(disable)).toBe(true);
        expect(isDestructive(reveal)).toBe(false);
    });
});

describe('settingsForms', () => {
    it('should use one form per group, all of them with the csrf token', () => {
        const email = getFlowNode({ group: 'profile', name: 'traits.email' });
        const password = getFlowNode({ group: 'password', name: 'password' });
        const nodes = [csrf, email, submit('profile'), password, submit('password')];

        const forms = settingsForms(getFlow({ nodes }));

        expect(forms.map(({ group }) => group)).toStrictEqual(['profile', 'password']);
        expect(forms.map(({ fields }) => fields)).toStrictEqual([
            [csrf, email],
            [csrf, password],
        ]);
    });
});

describe('registrationStep', () => {
    it.each([
        ['one step', [csrf, submit('password')], undefined],
        ['the traits', [csrf, submit('profile')], 1],
        ['the credentials', [csrf, getFlowNode({ group: 'profile', name: 'screen', inputType: 'submit' })], 2],
    ])('should know a registration with %s', (_, nodes, step) => {
        expect(registrationStep(getFlow({ nodes }))).toBe(step);
    });
});
