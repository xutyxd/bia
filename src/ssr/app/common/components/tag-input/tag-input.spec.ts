import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideAppTesting } from '@mocks/app-testing.mock';

import { TagInput } from './tag-input';

describe('TagInput', () => {
    let fixture: ComponentFixture<TagInput>;
    let element: HTMLElement;
    let field: HTMLInputElement;

    const render = async (value: string[] = []) => {
        fixture = TestBed.createComponent(TagInput);
        fixture.componentRef.setInput('label', 'Scopes');
        fixture.componentRef.setInput('hint', 'Intro para añadir');
        fixture.componentRef.setInput('suggestions', ['openid', 'email']);
        fixture.componentRef.setInput('value', value);
        element = fixture.nativeElement;
        await fixture.whenStable();
        field = element.querySelector('input')!;
    };
    const press = (key: string) => {
        const event = new KeyboardEvent('keydown', { key, cancelable: true });
        field.dispatchEvent(event);

        return event;
    };
    const tags = () => fixture.componentInstance.value();

    beforeEach(() => {
        TestBed.configureTestingModule({ providers: provideAppTesting() });
    });

    describe('TagInput instance', () => {
        it('should show the tags, the label and the suggestions', async () => {
            await render(['openid']);

            expect(element.querySelector('label')?.textContent).toBe('Scopes');
            expect(element.querySelector('label')?.getAttribute('for')).toBe(field.id);
            expect(element.querySelector('.tag-input__tag')?.textContent).toContain('openid');
            expect([...element.querySelectorAll('option')].map((option) => option.value)).toStrictEqual([
                'openid',
                'email',
            ]);
            expect(element.textContent).toContain('Intro para añadir');
        });
    });

    describe('TagInput keydown', () => {
        it('should not add anything when nothing is written', async () => {
            await render(['openid']);

            const event = press('Enter');

            expect(event.defaultPrevented).toBe(true);
            expect(tags()).toStrictEqual(['openid']);
        });

        it('should let any other key be written', async () => {
            await render();
            field.value = 'open';

            const event = press('a');

            expect(event.defaultPrevented).toBe(false);
            expect(tags()).toStrictEqual([]);
        });

        it('should remove the last tag with backspace when nothing is written', async () => {
            await render(['openid', 'email']);

            press('Backspace');

            expect(tags()).toStrictEqual(['openid']);
        });

        it('should keep the tags with backspace while something is written', async () => {
            await render(['openid']);
            field.value = 'ema';

            press('Backspace');

            expect(tags()).toStrictEqual(['openid']);
        });

        it('should add what is written, without repeating tags', async () => {
            await render(['openid']);
            field.value = 'email, openid profile';

            press(',');

            expect(tags()).toStrictEqual(['openid', 'email', 'profile']);
            expect(field.value).toBe('');
        });
    });

    describe('TagInput commit', () => {
        it('should add what is written when it loses the focus', async () => {
            await render();
            field.value = 'offline';

            field.dispatchEvent(new Event('blur'));

            expect(tags()).toStrictEqual(['offline']);
        });
    });

    describe('TagInput remove', () => {
        it('should remove the tag', async () => {
            await render(['openid', 'email']);

            element.querySelector<HTMLButtonElement>('[aria-label="Quitar openid"]')?.click();
            await fixture.whenStable();

            expect(tags()).toStrictEqual(['email']);
            expect(element.querySelectorAll('.tag-input__tag')).toHaveLength(1);
        });
    });
});
