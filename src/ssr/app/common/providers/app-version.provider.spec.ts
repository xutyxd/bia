import { TransferState } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { AppFooter } from '@common/components/app-footer/app-footer';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';

import { APP_VERSION, VERSION_STATE } from './app-version.provider';

describe('APP_VERSION', () => {
    let authApi: ReturnType<typeof getAuthApi>;

    beforeEach(() => {
        authApi = getAuthApi();
        TestBed.configureTestingModule({ providers: provideAppTesting(authApi) });
    });

    it('should use the one that came with the page', () => {
        TestBed.inject(TransferState).set(VERSION_STATE, '1.2.0');

        expect(TestBed.inject(APP_VERSION)()).toBe('1.2.0');
        expect(authApi.healthCheck).not.toHaveBeenCalled();
    });

    it('should ask the API when the screen is only rendered in the browser', async () => {
        authApi.healthCheck.mockResolvedValue({ version: '1.2.0' });

        const fixture = TestBed.createComponent(AppFooter);

        await vi.waitFor(async () => {
            await fixture.whenStable();
            expect((fixture.nativeElement as HTMLElement).textContent).toContain('Bia v1.2.0');
        });
    });

    it('should show nothing when the API fails', async () => {
        authApi.healthCheck.mockRejectedValue(new Error('Any'));

        const fixture = TestBed.createComponent(AppFooter);
        await fixture.whenStable();

        expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Bia v');
    });
});
