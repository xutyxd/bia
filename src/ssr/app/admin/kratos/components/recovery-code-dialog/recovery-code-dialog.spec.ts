import { TestBed } from '@angular/core/testing';

import { S84_DIALOG_DATA } from '@xutyxd/shell-84/dialog';

import { provideAppTesting } from '@mocks/app-testing.mock';

import { RecoveryCodeDialog } from './recovery-code-dialog';

describe('RecoveryCodeDialog', () => {
    describe('RecoveryCodeDialog instance', () => {
        it('should show code and link', async () => {
            const data = { code: '123456', link: 'http://localhost/recovery', expiresAt: '2026-01-01T10:00:00.000Z' };
            TestBed.configureTestingModule({
                providers: [...provideAppTesting(), { provide: S84_DIALOG_DATA, useValue: data }],
            });

            const fixture = TestBed.createComponent(RecoveryCodeDialog);
            await fixture.whenStable();

            const element = fixture.nativeElement as HTMLElement;
            expect(element.querySelector('.recovery-code__code')?.textContent).toBe('123456');
            expect(element.textContent).toContain('http://localhost/recovery');
        });
    });
});
