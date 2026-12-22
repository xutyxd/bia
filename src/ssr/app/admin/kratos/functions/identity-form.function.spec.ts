import { getIdentitySchema } from '@mocks/identity.mock';

import { identityFields } from './identity-fields.function';
import { createIdentityForm, identityTraits } from './identity-form.function';

const fields = identityFields(getIdentitySchema());

describe('createIdentityForm', () => {
    it('should be empty without traits', () => {
        expect(createIdentityForm(fields).value).toStrictEqual({
            email: '',
            username: '',
            'name/first': '',
            age: '',
            newsletter: false,
        });
    });

    it('should read nested traits', () => {
        const form = createIdentityForm(fields, { email: 'ada@example.com', name: { first: 'Ada' } });

        expect(form.value).toMatchObject({ email: 'ada@example.com', 'name/first': 'Ada' });
    });
});

describe('identityTraits', () => {
    it('should remove empty fields', () => {
        const traits = { email: 'ada@example.com', name: { first: 'Ada' } };
        const form = createIdentityForm(fields, traits);
        form.patchValue({ 'name/first': '' });

        expect(identityTraits(form, traits)).toStrictEqual({ email: 'ada@example.com', newsletter: false });
    });

    it('should keep traits that have no field, without changing the original', () => {
        const traits = { tags: ['a'], name: { first: 'Ada', last: 'Lovelace' } };
        const form = createIdentityForm(fields, traits);
        form.patchValue({ 'name/first': 'Augusta', age: 36 });

        expect(identityTraits(form, traits)).toStrictEqual({
            tags: ['a'],
            name: { first: 'Augusta', last: 'Lovelace' },
            age: 36,
            newsletter: false,
        });
        expect(traits.name.first).toBe('Ada');
    });
});
