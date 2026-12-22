import { ValidatorFn } from '@angular/forms';

export interface IIdentityField {
    /** Path inside the traits, `name/first`. Angular forms do not support dots in the names of their controls */
    key: string;
    title: string;
    type: 'text' | 'email' | 'number' | 'checkbox';
    validators: ValidatorFn[];
}
