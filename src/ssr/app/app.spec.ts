import { TestBed } from '@angular/core/testing';

import { App } from './app';

describe('App', () => {
    describe('App instance', () => {
        it('should create the app', () => {
            const fixture = TestBed.createComponent(App);

            expect(fixture.componentInstance).toBeInstanceOf(App);
        });
    });
});
