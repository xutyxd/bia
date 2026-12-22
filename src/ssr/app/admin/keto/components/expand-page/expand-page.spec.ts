import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { KetoNamespace } from '@package';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getExpandTree, getKetoNamespaces } from '@mocks/keto-app.mock';

import { ExpandPage } from './expand-page';

describe('ExpandPage', () => {
    let fixture: ComponentFixture<ExpandPage>;
    let element: HTMLElement;
    let authApi: ReturnType<typeof getAuthApi>;
    let navigate: ReturnType<typeof vi.fn>;

    const render = async (params: Record<string, string> = {}, namespaces: KetoNamespace[] = []) => {
        authApi.admin.keto.namespaces.mockResolvedValue(namespaces);
        fixture = TestBed.createComponent(ExpandPage);
        Object.entries(params).forEach(([name, value]) => fixture.componentRef.setInput(name, value));
        element = fixture.nativeElement;
        await fixture.whenStable();
    };
    const fill = (name: string, value: string) => {
        const input = element.querySelector<HTMLInputElement>(`input[name=${name}]`)!;
        input.value = value;
        input.dispatchEvent(new Event('input'));
    };
    const submit = async () => {
        element.querySelector<HTMLButtonElement>('button[type=submit]')?.click();
        await fixture.whenStable();
    };

    beforeEach(() => {
        authApi = getAuthApi();
        TestBed.configureTestingModule({ providers: provideAppTesting(authApi) });
        navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true) as never;
    });

    describe('ExpandPage instance', () => {
        it('should not expand until the question is complete', async () => {
            await render({ namespace: 'Group', object: 'devs' });

            expect(authApi.admin.keto.expand).not.toHaveBeenCalled();
            expect(element.querySelector('h2')).toBeNull();
        });

        it('should say when it fails', async () => {
            authApi.admin.keto.expand.mockRejectedValue(new Error('Any'));

            await render({ namespace: 'Group', object: 'devs', relation: 'members' });

            expect(element.querySelector('[role=alert]')?.textContent).toBe('No se han podido cargar los datos.');
        });

        it('should say when nobody has the relation', async () => {
            authApi.admin.keto.expand.mockResolvedValue(getExpandTree({ children: [] }));

            await render({ namespace: 'Group', object: 'devs', relation: 'members' });

            expect(element.textContent).toContain('Nadie tiene esta relación.');
            expect(element.querySelector('app-expand-node')).toBeNull();
        });

        it('should show the tree of the question in the url', async () => {
            authApi.admin.keto.expand.mockResolvedValue(getExpandTree());

            await render({ namespace: 'Group', object: 'devs', relation: 'members', maxDepth: '3' });

            expect(authApi.admin.keto.expand).toHaveBeenCalledWith({
                namespace: 'Group',
                object: 'devs',
                relation: 'members',
                maxDepth: 3,
            });
            expect(element.querySelector('h2')?.textContent).toBe('Group:devs#members');
            expect(element.querySelector('app-expand-node')).not.toBeNull();
            expect(element.querySelector<HTMLInputElement>('input[name=object]')?.value).toBe('devs');
            expect(element.querySelector<HTMLInputElement>('input[name=namespace]')?.value).toBe('Group');
        });

        it('should offer the namespaces and relations of the model', async () => {
            authApi.admin.keto.expand.mockResolvedValue(getExpandTree());

            await render({ namespace: 'Group', object: 'devs', relation: 'members' }, getKetoNamespaces());

            expect(authApi.admin.keto.expand).toHaveBeenCalledWith(expect.objectContaining({ maxDepth: undefined }));
            expect(element.querySelector('s84-select[name=namespace]')?.textContent).toContain('Group');
            expect(element.querySelector('s84-select[name=relation]')?.textContent).toContain('members');
        });
    });

    describe('ExpandPage expand', () => {
        it('should leave the depth out when it is not written', async () => {
            await render();
            fill('namespace', ' Group ');
            fill('object', 'devs');
            fill('relation', 'members');

            await submit();

            expect(navigate).toHaveBeenCalledWith([], {
                queryParams: { namespace: 'Group', object: 'devs', relation: 'members', maxDepth: null },
            });
        });

        it('should put the question in the url', async () => {
            await render({ namespace: 'Group', object: 'devs', relation: 'members' });
            fill('object', 'ops');
            fill('maxDepth', '4');

            await submit();

            expect(navigate).toHaveBeenCalledWith([], {
                queryParams: { namespace: 'Group', object: 'ops', relation: 'members', maxDepth: '4' },
            });
        });
    });
});
