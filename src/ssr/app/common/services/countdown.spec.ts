import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { countdown } from './countdown';

@Component({ template: '{{ left() }}' })
class Clock {
    public readonly until = signal<string | undefined>(undefined);
    public readonly left = countdown(() => this.until());
}

describe('countdown', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
        vi.setSystemTime(new Date('2026-01-01T10:00:00Z'));
    });

    afterEach(() => vi.useRealTimers());

    it('should count down every second and stop at zero', async () => {
        const fixture = TestBed.createComponent(Clock);
        fixture.componentInstance.until.set('2026-01-01T10:01:05Z');
        await fixture.whenStable();

        expect(fixture.componentInstance.left()).toBe('01:05');

        vi.advanceTimersByTime(2000);
        expect(fixture.componentInstance.left()).toBe('01:03');

        vi.advanceTimersByTime(120_000);
        expect(fixture.componentInstance.left()).toBe('00:00');

        fixture.destroy();
    });

    it('should be empty without date', () => {
        const fixture = TestBed.createComponent(Clock);

        expect(fixture.componentInstance.left()).toBeUndefined();
    });
});
