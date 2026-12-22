import { DOCUMENT, LOCALE_ID, makeStateKey, PLATFORM_ID, REQUEST, TransferState } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { TranslocoService } from '@jsverse/transloco';

import { APP_LANGUAGE, provideLanguage } from './language.provider';

describe('APP_LANGUAGE', () => {
    const STATE = makeStateKey<string>('LANGUAGE');

    it('should take the language of the request in the server and pass it to the browser', () => {
        const request = new Request('http://localhost/login', {
            headers: { cookie: 'other=1', 'accept-language': 'en-US,en;q=0.9,es;q=0.5' },
        });
        TestBed.configureTestingModule({
            providers: [
                { provide: REQUEST, useValue: request },
                { provide: PLATFORM_ID, useValue: 'server' },
            ],
        });

        expect(TestBed.inject(APP_LANGUAGE)).toBe('en');
        expect(TestBed.inject(TransferState).get(STATE, null)).toBe('en');
    });

    it('should use the default one while the build reads the routes', () => {
        TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });

        expect(TestBed.inject(APP_LANGUAGE)).toBe('es');
    });

    it('should keep the one of the server in the browser', () => {
        TestBed.inject(TransferState).set(STATE, 'en');

        expect(TestBed.inject(APP_LANGUAGE)).toBe('en');
    });

    it('should decide in the browser when the page was not rendered in the server', () => {
        TestBed.inject(DOCUMENT).cookie = 'bia-lang=en';

        expect(TestBed.inject(APP_LANGUAGE)).toBe('en');

        TestBed.inject(DOCUMENT).cookie = 'bia-lang=; max-age=0';
    });
});

describe('provideLanguage', () => {
    it('should activate the language everywhere', async () => {
        const setActiveLang = vi.fn();
        TestBed.configureTestingModule({
            providers: [
                provideLanguage(),
                { provide: APP_LANGUAGE, useValue: 'en' },
                { provide: TranslocoService, useValue: { setActiveLang } },
            ],
        });

        TestBed.inject(TransferState);
        await TestBed.compileComponents();

        expect(TestBed.inject(LOCALE_ID)).toBe('en');
        expect(TestBed.inject(DOCUMENT).documentElement.lang).toBe('en');
        expect(setActiveLang).toHaveBeenCalledWith('en');
    });
});
