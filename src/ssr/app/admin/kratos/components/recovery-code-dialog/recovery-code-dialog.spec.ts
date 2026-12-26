import { TestBed } from '@angular/core/testing';

import { LL_DIALOG_DATA } from '@litline/design/dialog';

import { provideAppTesting } from '@mocks/app-testing.mock';

import { RecoveryCodeDialog } from './recovery-code-dialog';

describe('RecoveryCodeDialog', () => {
    describe('RecoveryCodeDialog instance', () => {
        it('should show code and link', async () => {
            const data = { code: '123456', link: 'http://localhost/recovery', expiresAt: '2026-01-01T10:00:00.000Z' };
            TestBed.configureTestingModule({
                providers: [...provideAppTesting(), { provide: LL_DIALOG_DATA, useValue: data }],
            });

            const fixture = TestBed.createComponent(RecoveryCodeDialog);
            await fixture.whenStable();

            const element = fixture.nativeElement as HTMLElement;
            expect(element.querySelector('.recovery-code .bia-code')?.textContent).toBe('123456');
            expect(element.textContent).toContain('http://localhost/recovery');
        });
    });
});
