import { TestBed } from '@angular/core/testing';

import { S84_DIALOG_DATA } from '@xutyxd/shell-84/dialog';

import { provideAppTesting } from '@mocks/app-testing.mock';

import { ClientSecretDialog } from './client-secret-dialog';

describe('ClientSecretDialog', () => {
    describe('ClientSecretDialog instance', () => {
        it('should show the secret only once, ready to copy', async () => {
            const data = { clientId: 'portal', clientSecret: 's3cr3t' };
            TestBed.configureTestingModule({
                providers: [...provideAppTesting(), { provide: S84_DIALOG_DATA, useValue: data }],
            });

            const fixture = TestBed.createComponent(ClientSecretDialog);
            await fixture.whenStable();

            const element = fixture.nativeElement as HTMLElement;
            expect(element.textContent).toContain('no se podrá volver a ver');
            expect(element.querySelector('dd')?.textContent).toBe('portal');
            expect(element.querySelector('.client-secret__secret')?.textContent).toBe('s3cr3t');
            expect(element.querySelector('.s84-copy-button')).not.toBeNull();
        });
    });
});
