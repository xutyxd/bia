import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideAppTesting } from '@mocks/app-testing.mock';

import { ListInput } from './list-input';

describe('ListInput', () => {
    let fixture: ComponentFixture<ListInput>;
    let element: HTMLElement;

    const render = async (value: string[]) => {
        fixture = TestBed.createComponent(ListInput);
        fixture.componentRef.setInput('label', 'URLs');
        fixture.componentRef.setInput('hint', 'Una por fila');
        fixture.componentRef.setInput('value', value);
        element = fixture.nativeElement;
        await fixture.whenStable();
    };
    const inputs = () => [...element.querySelectorAll<HTMLInputElement>('input')];

    beforeEach(() => {
        TestBed.configureTestingModule({ providers: provideAppTesting() });
    });

    describe('ListInput instance', () => {
        it('should show one input per item', async () => {
            await render(['https://a.test', 'https://b.test']);

            expect(element.querySelector('legend')?.textContent).toBe('URLs');
            expect(element.textContent).toContain('Una por fila');
            expect(inputs().map((input) => input.value)).toStrictEqual(['https://a.test', 'https://b.test']);
            expect(inputs()[1].getAttribute('aria-label')).toBe('URLs 2');
        });
    });

    describe('ListInput change', () => {
        it('should change only the item written', async () => {
            await render(['https://a.test', 'https://b.test']);

            inputs()[1].value = 'https://c.test';
            inputs()[1].dispatchEvent(new Event('input'));

            expect(fixture.componentInstance.value()).toStrictEqual(['https://a.test', 'https://c.test']);
        });
    });

    describe('ListInput add', () => {
        it('should add an empty item, ready to write in it', async () => {
            await render(['https://a.test']);

            [...element.querySelectorAll('button')].at(-1)?.click();
            await fixture.whenStable();

            expect(fixture.componentInstance.value()).toStrictEqual(['https://a.test', '']);
            expect(document.activeElement).toBe(inputs()[1]);
        });
    });

    describe('ListInput remove', () => {
        it('should remove the item', async () => {
            await render(['https://a.test', 'https://b.test']);

            element.querySelector<HTMLButtonElement>('[aria-label="Quitar https://a.test"]')?.click();
            await fixture.whenStable();

            expect(fixture.componentInstance.value()).toStrictEqual(['https://b.test']);
            expect(inputs()).toHaveLength(1);
        });
    });
});
