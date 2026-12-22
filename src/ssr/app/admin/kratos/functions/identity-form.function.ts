import { FormControl, FormRecord } from '@angular/forms';

import { Identity } from '@package';

import { IIdentityField } from '../interfaces/identity-field.interface';

type Traits = Identity['traits'];
type Value = string | number | boolean | null;

const asObject = (value: unknown) => (value && typeof value === 'object' ? (value as Traits) : undefined);

function read(traits: Traits, key: string) {
    return key.split('/').reduce<unknown>((value, name) => asObject(value)?.[name], traits);
}

function write(traits: Traits, key: string, value: unknown) {
    const [name, ...rest] = key.split('/');

    if (!rest.length) {
        if (value === undefined) {
            delete traits[name];
        } else {
            traits[name] = value;
        }
        return;
    }

    const child = asObject(traits[name]) ?? {};
    write(child, rest.join('/'), value);

    if (Object.keys(child).length) {
        traits[name] = child;
    } else {
        delete traits[name];
    }
}

export function createIdentityForm(fields: IIdentityField[], traits: Traits = {}) {
    const controls = fields.map(({ key, type, validators }) => {
        const value = read(traits, key) ?? (type === 'checkbox' ? false : '');

        return [key, new FormControl<Value>(value as Value, validators)];
    });

    return new FormRecord<FormControl<Value>>(Object.fromEntries(controls));
}

/** Traits with the values of the form. Empty fields are removed, and traits without field are kept */
export function identityTraits(form: ReturnType<typeof createIdentityForm>, traits: Traits = {}): Traits {
    const result = structuredClone(traits);

    Object.entries(form.getRawValue()).forEach(([key, value]) => {
        write(result, key, value === '' || value === null ? undefined : value);
    });

    return result;
}
