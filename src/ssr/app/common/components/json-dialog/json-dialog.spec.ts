import { TestBed } from '@angular/core/testing';

import { LL_DIALOG_DATA } from '@litline/design/dialog';

import { provideAppTesting } from '@mocks/app-testing.mock';

import { JsonDialog } from './json-dialog';

describe('JsonDialog', () => {
    describe('JsonDialog instance', () => {
        it('should show the value as JSON, ready to copy', async () => {
            const data = { title: 'key-id', value: { kid: 'key-id', keys: [1] } };
            TestBed.configureTestingModule({
                providers: [...provideAppTesting(), { provide: LL_DIALOG_DATA, useValue: data }],
            });

            const fixture = TestBed.createComponent(JsonDialog);
            await fixture.whenStable();

            const element = fixture.nativeElement as HTMLElement;
            expect(element.querySelector('[llDialogTitle]')?.textContent).toContain('key-id');
            expect(JSON.parse(element.querySelector('pre')?.textContent ?? '')).toStrictEqual(data.value);
            expect(element.querySelector('.ll-copy-button')?.textContent).toContain('Copiar');
        });
    });
});
