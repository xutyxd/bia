import { getIdentitySchema } from '@mocks/identity.mock';

import { identityFields } from './identity-fields.function';
import { createIdentityForm } from './identity-form.function';

describe('identityFields', () => {
    it('should return nothing when the schema has no traits', () => {
        expect(identityFields({ id: 'empty', schema: {} })).toStrictEqual([]);
    });

    it('should flatten nested traits and leave out the ones without input', () => {
        const fields = identityFields(getIdentitySchema()).map(({ key, title, type }) => ({ key, title, type }));

        expect(fields).toStrictEqual([
            { key: 'email', title: 'Email address', type: 'email' },
            { key: 'username', title: 'Username', type: 'text' },
            { key: 'name/first', title: 'First name', type: 'text' },
            { key: 'age', title: 'age', type: 'number' },
            { key: 'newsletter', title: 'Newsletter', type: 'checkbox' },
        ]);
    });

    it('should validate what the schema says', () => {
        const form = createIdentityForm(identityFields(getIdentitySchema()));

        form.patchValue({ email: 'x', username: 'UPPER' });

        expect(form.controls['email'].errors).toMatchObject({ email: true, minlength: {} });
        expect(form.controls['username'].hasError('pattern')).toBe(true);
        expect(form.controls['name/first'].valid).toBe(true);
        expect(form.controls['newsletter'].valid).toBe(true);

        form.patchValue({ email: '', username: 'ada' });

        expect(form.controls['email'].hasError('required')).toBe(true);
        expect(form.controls['username'].valid).toBe(true);
    });
});
