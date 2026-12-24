import { getGraphNamespaces, getGraphTuples } from '@mocks/relation-graph.mock';

import { accepts, buildGraph, edgeKey, nodeKey, objectRef, subjectRef } from './build-graph.function';

describe('buildGraph', () => {
    const MODEL = getGraphNamespaces();

    const nodeOf = (key: string, texts?: string[], model = MODEL) =>
        buildGraph(getGraphTuples(texts), model).nodes.find((node) => node.key === key);

    describe('nodeKey', () => {
        it('should not mistake a subject id for an object with the same text', () => {
            expect(nodeKey({ name: 'User:ada' })).not.toBe(nodeKey({ namespace: 'User', name: 'ada' }));
        });
    });

    describe('objectRef and subjectRef', () => {
        it('should be the two ends of the tuple', () => {
            const [byId, bySet] = getGraphTuples(['Group:acme#members_user@ada', 'Role:member#members_group@Group:acme']);

            expect(subjectRef(byId)).toStrictEqual({ name: 'ada' });
            expect(objectRef(byId)).toStrictEqual({ namespace: 'Group', name: 'acme' });
            expect(subjectRef(bySet)).toStrictEqual({ namespace: 'Group', name: 'acme' });
        });
    });

    describe('edgeKey', () => {
        it('should tell apart the relation of a subject set', () => {
            const [plain, gated] = getGraphTuples(['Role:a#members_group@Group:b', 'Role:a#members_group@Group:b#owners']);

            expect(edgeKey(plain)).not.toBe(edgeKey(gated));
        });
    });

    describe('accepts', () => {
        const relation = (namespace: string, name: string) =>
            MODEL.find((declared) => declared.name === namespace)!.relations.find((declared) => declared.name === name)!;

        it('should not accept a subject the relation does not name', () => {
            expect(accepts(MODEL, relation('Application', 'app.use'), { name: 'ada' })).toBe(false);
            expect(accepts(MODEL, relation('Application', 'app.use'), { namespace: 'Group', name: 'acme' })).toBe(false);
        });

        it('should ask for the relation of the subject when the model does', () => {
            const gated = { name: 'viewers', subjects: [{ namespace: 'Group', relation: 'members' }] };

            expect(accepts(MODEL, gated, { namespace: 'Group', name: 'acme' })).toBe(false);
            expect(accepts(MODEL, gated, { namespace: 'Group', name: 'acme' }, 'members')).toBe(true);
        });

        it('should accept a subject id where the model has people, and anything when it does not say', () => {
            expect(accepts(MODEL, relation('Group', 'members_user'), { name: 'ada' })).toBe(true);
            expect(accepts(MODEL, { name: 'any', subjects: [] }, { namespace: 'Role', name: 'member' })).toBe(true);
        });
    });

    describe('buildGraph', () => {
        it('should be empty without tuples', () => {
            expect(buildGraph([], MODEL)).toStrictEqual({ nodes: [], edges: [] });
        });

        it('should be the same whatever the order of the tuples', () => {
            expect(buildGraph(getGraphTuples().reverse(), MODEL)).toStrictEqual(buildGraph(getGraphTuples(), MODEL));
        });

        it('should tell who, through what and on what', () => {
            expect(nodeOf('@ada')?.kind).toBe('who');
            expect(nodeOf('Group:acme')?.kind).toBe('via');
            expect(nodeOf('Application:portal')?.kind).toBe('what');
            // Something inherits from it, but it is still what is protected
            expect(nodeOf('Resource:docs')?.kind).toBe('what');
        });

        it('should guess it from the cables when there is no model', () => {
            expect(nodeOf('Machine:ci', ['Group:acme#members@Machine:ci'], [])?.kind).toBe('who');
            expect(nodeOf('Group:acme', undefined, [])?.kind).toBe('via');
            expect(nodeOf('Application:portal', undefined, [])?.kind).toBe('what');
        });

        it('should have a port per relation in use, in the order of the model', () => {
            const node = nodeOf('Resource:docs', [
                'Resource:docs#viewers_group@Group:acme',
                'Resource:docs#other@Group:acme',
                'Resource:docs#editors_user@ada',
                'Resource:docs#editors_user@bea',
            ]);

            expect(node?.ports).toStrictEqual(['editors_user', 'viewers_group', 'other']);
        });

        it('should have permissions only at the end of the story', () => {
            expect(nodeOf('Resource:docs')?.permissions).toStrictEqual(['read', 'update']);
            expect(nodeOf('Group:acme')?.permissions).toStrictEqual([]);
        });

        it('should have an output only when something takes it', () => {
            expect(nodeOf('Application:portal')?.output).toBe(false);
            expect(nodeOf('Group:acme')?.output).toBe(true);
        });

        it('should mark what the model does not expect', () => {
            const { edges } = buildGraph(
                getGraphTuples([
                    'Application:portal#app.use@ada',
                    'Application:portal#unknown@Role:member',
                    'Group:acme#members_user@ada',
                    'Other:thing#any@ada',
                ]),
                MODEL,
            );

            expect(edges.filter(({ expected }) => !expected).map(({ relation }) => relation)).toStrictEqual([
                'app.use',
                'unknown',
            ]);
        });

        it('should gate a cable by the relation of its subject, but not by a permission', () => {
            const { edges } = buildGraph(
                getGraphTuples(['Role:a#members_group@Group:b#members_user', 'Role:a#members_group@Resource:c#read']),
                MODEL,
            );

            expect(edges.map(({ gate }) => gate)).toStrictEqual(['members_user', undefined]);
        });

        it('should close a loop as far as possible from who enters it', () => {
            const { edges } = buildGraph(
                getGraphTuples([
                    'Group:a#members_group@Group:b',
                    'Group:b#members_group@Group:a',
                    'Group:b#members_user@ada',
                    'Group:c#members_group@Group:c',
                ]),
                MODEL,
            );

            expect(edges.filter(({ loop }) => loop).map(({ key }) => key)).toStrictEqual([
                'Group:b#members_group Group:a',
                'Group:c#members_group Group:c',
            ]);
        });

        it('should have the drafts until a tuple names them', () => {
            const drafts = [
                { namespace: 'Role', name: 'new' },
                { namespace: 'Role', name: 'member' },
            ];
            const { nodes } = buildGraph(getGraphTuples(), MODEL, drafts);

            expect(nodes.filter(({ draft }) => draft).map(({ key }) => key)).toStrictEqual(['Role:new']);
            expect(nodes.filter(({ key }) => key === 'Role:member')).toHaveLength(1);
        });
    });
});
