import { ValidatorFn, Validators } from '@angular/forms';

import { IdentitySchema } from '@package';

import { IIdentityField } from '../interfaces/identity-field.interface';
import { IJSONSchema } from '../interfaces/json-schema.interface';

const SUPPORTED_TYPES = ['string', 'number', 'integer', 'boolean'];

function fieldType({ type, format }: IJSONSchema): IIdentityField['type'] {
    if (type === 'boolean') {
        return 'checkbox';
    }

    if (type === 'string') {
        return format === 'email' ? 'email' : 'text';
    }

    return 'number';
}

function fieldValidators({ format, pattern, minLength, maxLength }: IJSONSchema, required: boolean) {
    const validators: (ValidatorFn | false | undefined)[] = [
        required && Validators.required,
        format === 'email' && Validators.email,
        !!pattern && Validators.pattern(pattern),
        minLength !== undefined && Validators.minLength(minLength),
        maxLength !== undefined && Validators.maxLength(maxLength),
    ];

    return validators.filter((validator): validator is ValidatorFn => !!validator);
}

function walk(schema: IJSONSchema, parents: string[], parentRequired: boolean): IIdentityField[] {
    return Object.entries(schema.properties ?? {}).flatMap(([name, property]) => {
        const path = [...parents, name];
        const required = parentRequired && !!schema.required?.includes(name);

        if (property.type === 'object') {
            return walk(property, path, required);
        }

        // Lists and unions have no input of their own: they are kept as they are when the identity is saved
        if (!SUPPORTED_TYPES.includes(property.type ?? '')) {
            return [];
        }

        return {
            key: path.join('/'),
            title: property.title ?? name,
            type: fieldType(property),
            validators: fieldValidators(property, required && property.type !== 'boolean'),
        };
    });
}

/** Fields to edit the traits defined by an identity schema, flattening nested objects */
export function identityFields({ schema }: IdentitySchema): IIdentityField[] {
    const traits = (schema as IJSONSchema).properties?.['traits'];

    return traits ? walk(traits, [], true) : [];
}
