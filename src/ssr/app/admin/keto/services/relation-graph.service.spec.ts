import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { BiaApiError, PermissionCheckBatchResult, RelationTuple } from '@package';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAccess } from '@mocks/access.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getIdentity } from '@mocks/identity.mock';
import { getGraphNamespaces, getGraphTuples } from '@mocks/relation-graph.mock';

import { RelationGraphService } from './relation-graph.service';

const ADA = '32da920e-b78c-4d5f-a0d8-623ba658d5d3';

describe('RelationGraphService', () => {
    let service: RelationGraphService;
    let authApi: ReturnType<typeof getAuthApi>;
    let keto: ReturnType<typeof getAuthApi>['admin']['keto'];

    const settle = () => TestBed.inject(ApplicationRef).whenStable();
    const load = async (tuples: RelationTuple[] = getGraphTuples(), truncated = false) => {
        keto.graph.mockResolvedValue({ tuples, truncated });
        service = TestBed.inject(RelationGraphService);
        await settle();
    };
    /** Somebody changes the tuples and the graph finds out */
    const change = async (tuples: RelationTuple[], truncated = false) => {
        keto.graph.mockResolvedValue({ tuples, truncated });
        service.refresh();
        await settle();
    };
    /** Keto allows what the test says */
    const allow = (allows: (tuple: RelationTuple) => PermissionCheckBatchResult[number]) =>
        keto.checkBatch.mockImplementation(async (tuples: RelationTuple[]) => tuples.map(allows));
    const nodeKeys = () => service.graph().nodes.map(({ key }) => key);
    const people = (count: number) =>
        Array.from({ length: count }, (_, index) => `Group:acme#members_user@user-${index}`);

    beforeEach(() => {
        authApi = getAuthApi();
        keto = authApi.admin.keto;
        keto.namespaces.mockResolvedValue(getGraphNamespaces());
        allow(() => ({ allowed: false }));
        TestBed.configureTestingModule({ providers: [...provideAppTesting(authApi), RelationGraphService] });
    });

    afterEach(() => vi.useRealTimers());

    describe('RelationGraphService areas', () => {
        beforeEach(() => authApi.admin.access.get.mockResolvedValue(getAccess()));

        it('should put the areas of Bia on the table although no tuple names them', async () => {
            await load();

            expect(service.nodes().get('Resource:bia/clients')?.draft).toBe(true);
            expect(service.discardable(service.nodes().get('Resource:bia/clients')!)).toBe(false);
            expect(service.count()).toBe(7);

            service.areasShown.set(false);
            expect(nodeKeys()).toHaveLength(7);
        });

        it('should be the same node when a tuple names it', async () => {
            await load(getGraphTuples(['Resource:bia/clients#viewers_user@ada']));

            expect(nodeKeys()).toStrictEqual(['@ada', 'Resource:bia/clients', 'Resource:bia/messages']);
            expect(service.nodes().get('Resource:bia/clients')?.draft).toBe(false);
        });

        it('should leave them out around a node', async () => {
            await load();

            service.focus.set({ subjectId: 'ada' });
            await settle();

            expect(service.nodes().has('Resource:bia/clients')).toBe(false);
        });
    });

    describe('RelationGraphService instance', () => {
        it('should say that it failed', async () => {
            keto.graph.mockRejectedValue(new Error('Any'));
            service = TestBed.inject(RelationGraphService);
            await settle();

            expect(service.failed()).toBe(true);
            expect(service.loaded()).toBe(false);
        });

        it('should load without a model', async () => {
            keto.namespaces.mockRejectedValue(new Error('Any'));

            await load();

            expect(service.loaded()).toBe(true);
            expect(service.warnings()).toStrictEqual([]);
        });

        it('should have the whole graph', async () => {
            await load();

            expect(service.loaded()).toBe(true);
            expect(service.count()).toBe(7);
            expect(service.truncated()).toBe(false);
            expect(nodeKeys()).toHaveLength(7);
            expect(service.layout().boxes.size).toBe(7);
        });

        it('should warn about loops and about what the model does not expect', async () => {
            await load(getGraphTuples(['Group:a#members_group@Group:a', 'Application:portal#app.use@ada']));

            expect(service.warnings()).toHaveLength(2);
        });
    });

    describe('RelationGraphService refresh', () => {
        it('should keep the graph when it fails', async () => {
            await load();
            keto.graph.mockRejectedValue(new Error('Any'));

            service.refresh();
            await settle();

            expect(service.failed()).toBe(true);
            expect(service.loaded()).toBe(true);
            expect(service.count()).toBe(7);
        });

        it('should not draw again the same tuples in another order', async () => {
            await load();
            const graph = service.graph();

            await change(getGraphTuples().reverse());

            expect(service.graph()).toBe(graph);
            expect(service.changes()).toStrictEqual([]);
        });

        it('should write down what others change and highlight what is new', async () => {
            await load(getGraphTuples(['Group:acme#members_user@ada']));

            await change(getGraphTuples(['Group:acme#members_user@bea']));

            expect(service.changes().map(({ action, tuple }) => `${action} ${tuple.subjectId}`)).toStrictEqual([
                'insert bea',
                'delete ada',
            ]);
            expect([...service.fresh()]).toStrictEqual(['Group:acme#members_user @bea']);
        });

        it('should not take for changes what does not fit', async () => {
            await load(getGraphTuples(['Group:acme#members_user@ada']));

            await change(getGraphTuples(['Group:acme#members_user@bea']), true);

            expect(service.truncated()).toBe(true);
            expect(service.changes()).toStrictEqual([]);
        });

        it('should not move the graph while something is being plugged', async () => {
            await load();
            const count = service.count();
            service.plugging.set(true);

            keto.graph.mockResolvedValue({ tuples: [], truncated: false });
            service.refresh();
            await settle();
            const meanwhile = service.count();
            service.plugging.set(false);

            expect([meanwhile, service.count()]).toStrictEqual([count, 0]);
        });

        it('should ask by itself while it is live and nothing is being plugged', async () => {
            vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
            await load();
            expect(keto.graph).toHaveBeenCalledTimes(1);

            vi.advanceTimersByTime(5000);
            await settle();
            expect(keto.graph).toHaveBeenCalledTimes(2);

            service.plugging.set(true);
            vi.advanceTimersByTime(5000);
            service.plugging.set(false);
            service.live.set(false);
            vi.advanceTimersByTime(5000);
            await settle();

            expect(keto.graph).toHaveBeenCalledTimes(2);
        });
    });

    describe('RelationGraphService focus', () => {
        it('should ask only for what is around the node, and forget the rest', async () => {
            await load();
            service.put({ namespace: 'Role', name: 'new' });
            await change(getGraphTuples(['Group:acme#members_user@ada']));

            service.focus.set({ namespace: 'Group', object: 'acme' });
            await settle();

            expect(keto.graph).toHaveBeenLastCalledWith({ namespace: 'Group', object: 'acme' });
            expect(nodeKeys()).not.toContain('Role:new');
            expect(service.changes()).toStrictEqual([]);
        });
    });

    describe('RelationGraphService select', () => {
        it('should forget the selection when it is gone', async () => {
            await load();
            service.select({ node: '@bea' });
            expect(service.selectedNode()?.name).toBe('bea');

            await change(getGraphTuples(['Group:acme#members_user@ada']));

            expect(service.selection()).toStrictEqual({});
            expect(service.trace()).toBeUndefined();
        });

        it('should light what somebody can do with the answers of Keto', async () => {
            allow(({ relation }) => (relation === 'audit' ? { allowed: false, error: 'Any' } : { allowed: relation === 'read' }));
            await load();

            service.select({ node: '@ada' });
            await settle();

            expect(keto.checkBatch.mock.calls[0][0]).toContainEqual({
                namespace: 'Application',
                object: 'portal',
                relation: 'use',
                subjectId: 'ada',
            });
            expect(service.lights().get('Resource:docs#read')).toBe('allowed');
            expect(service.lights().get('Resource:docs#update')).toBe('denied');
            expect(service.lights().get('Application:portal#audit')).toBe('unknown');
            expect(service.trace()?.nodes).toContain('Resource:docs/2026');
            expect(service.trace()?.nodes).not.toContain('@bea');
        });

        it('should ask for an object as a subject set', async () => {
            keto.namespaces.mockResolvedValue([
                ...getGraphNamespaces(),
                { name: 'Machine', relations: [], permissions: [] },
            ]);
            await load(getGraphTuples(['Resource:docs#viewers_user@Machine:ci']));

            service.select({ node: 'Machine:ci' });
            await settle();

            expect(keto.checkBatch.mock.calls[0][0][0].subjectSet).toStrictEqual({
                namespace: 'Machine',
                object: 'ci',
                relation: '',
            });
        });

        it('should not ask what a group can do: it is not someone', async () => {
            await load();

            service.select({ node: 'Group:acme' });
            await settle();

            expect(keto.checkBatch).not.toHaveBeenCalled();
            expect(service.trace()?.nodes).toContain('@ada');
            expect(service.trace()?.nodes).toContain('Application:portal');
        });

        it('should light only who has the permission chosen, and how it gets to them', async () => {
            allow(({ subjectId }) => ({ allowed: subjectId === 'bea' }));
            await load();

            service.select({ node: 'Resource:docs/2026', permission: 'update' });
            await settle();

            expect(service.trace()?.nodes).toContain('@bea');
            expect(service.trace()?.nodes).not.toContain('@ada');
        });

        it('should follow a cable to both sides', async () => {
            await load();
            const { key } = service.graph().edges.find(({ target }) => target === 'Application:portal')!;

            service.select({ edge: key });

            expect(service.selectedEdge()?.key).toBe(key);
            expect(service.trace()?.nodes).toContain('@ada');
            expect(service.trace()?.nodes).not.toContain('Resource:docs');
        });

        it('should say how many permissions were not asked', async () => {
            // Each with someone else, so they are not folded
            await load(
                getGraphTuples(
                    Array.from({ length: 101 }, (_, index) => [
                        `Resource:doc-${index}#viewers_user@ada`,
                        `Resource:doc-${index}#editors_user@user-${index}`,
                    ]).flat(),
                ),
            );

            service.select({ node: '@ada' });
            await settle();

            expect(keto.checkBatch.mock.calls[0][0]).toHaveLength(200);
            expect(service.unasked()).toBe(2);
        });
    });

    describe('RelationGraphService find', () => {
        it('should find nothing without text', async () => {
            await load();

            expect(service.find('  ')).toStrictEqual([]);
        });

        it('should find by the name of the identity and by namespace', async () => {
            authApi.admin.kratos.identities.list.mockResolvedValue({ data: [getIdentity({ id: ADA })] });
            await load(getGraphTuples([`Group:acme#members_user@${ADA}`]));
            // The names are asked when something shows them
            service.names();
            await settle();

            expect(service.find('ADA@').map(({ name }) => name)).toStrictEqual([ADA]);
            expect(service.find('group:').map(({ key }) => key)).toStrictEqual(['Group:acme']);
            expect(service.title({ name: ADA })).toBe('ada@example.com');
        });
    });

    describe('RelationGraphService reveal', () => {
        it('should unfold the node where it is', async () => {
            await load(getGraphTuples(people(6)));
            const [fold] = service.graph().nodes.filter(({ members }) => members.length);
            expect(service.title(fold)).toBe('×6');

            service.reveal('@user-3');

            expect(service.selectedNode()?.name).toBe('user-3');
            expect(service.revealed()).toStrictEqual({ key: '@user-3' });
            expect(service.hasUnfolded()).toBe(true);

            service.fold();

            expect(nodeKeys()).toHaveLength(2);
        });
    });

    describe('RelationGraphService put', () => {
        it('should put a node on the table and take it off', async () => {
            await load();

            service.put({ namespace: 'Role', name: 'new' });
            expect(service.selectedNode()).toMatchObject({ key: 'Role:new', draft: true });

            service.discard(service.selectedNode()!);
            expect(nodeKeys()).not.toContain('Role:new');
        });
    });

    describe('RelationGraphService apply', () => {
        const [tuple] = getGraphTuples(['Role:member#members_user@ada']);

        it('should say why it could not', async () => {
            keto.relationTuples.patch.mockRejectedValue(new BiaApiError(409));
            await load();

            expect(await service.apply([{ action: 'insert', tuple }])).toBe(false);
            expect(service.error()).toBe('Ya existe otro elemento con esos datos.');
            expect(service.busy()).toBe(false);
            expect(keto.graph).toHaveBeenCalledTimes(1);
        });

        it('should write it and see it at once', async () => {
            keto.relationTuples.patch.mockResolvedValue(undefined);
            await load();
            keto.graph.mockResolvedValue({ tuples: [...getGraphTuples(), tuple], truncated: false });

            expect(await service.apply([{ action: 'insert', tuple }])).toBe(true);
            await settle();

            expect(keto.relationTuples.patch).toHaveBeenCalledWith([{ action: 'insert', tuple }]);
            expect(service.changes()).toMatchObject([{ action: 'insert', tuple }]);
        });

        it('should keep on the table what is left without cables', async () => {
            keto.relationTuples.patch.mockResolvedValue(undefined);
            await load([tuple]);
            keto.graph.mockResolvedValue({ tuples: [], truncated: false });

            await service.apply([{ action: 'delete', tuple }]);
            await settle();

            expect(service.graph().nodes).toMatchObject([
                { key: '@ada', draft: true },
                { key: 'Role:member', draft: true },
            ]);
        });
    });

    describe('RelationGraphService undo', () => {
        it('should do the opposite', async () => {
            const [tuple] = getGraphTuples();
            keto.relationTuples.patch.mockResolvedValue(undefined);
            await load();

            await service.undo({ id: 1, time: new Date(), action: 'insert', tuple });
            await service.undo({ id: 2, time: new Date(), action: 'delete', tuple });

            expect(keto.relationTuples.patch.mock.calls).toStrictEqual([
                [[{ action: 'delete', tuple }]],
                [[{ action: 'insert', tuple }]],
            ]);
        });
    });
});
