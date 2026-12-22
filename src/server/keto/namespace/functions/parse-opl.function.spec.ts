import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

import { parseOpl } from './parse-opl.function';

/** The file Keto loads in local: `npm run auth:ory:up` */
const LOCAL_FILE = fileURLToPath(new URL('../../../../../ory/namespaces.keto.ts', import.meta.url));

describe('parseOpl', () => {
    describe('parseOpl classes', () => {
        it('should return nothing without namespaces', () => {
            const namespaces = parseOpl('import { Namespace } from "@ory/keto-namespace-types";\nclass Helper {}');

            expect(namespaces).toStrictEqual([]);
        });

        it('should return a class without relations nor permissions', () => {
            const namespaces = parseOpl(
                'class User implements Namespace {}\nclass ServiceAccount implements Namespace {}',
            );

            expect(namespaces).toStrictEqual([
                { name: 'User', relations: [], permissions: [] },
                { name: 'ServiceAccount', relations: [], permissions: [] },
            ]);
        });

        it('should read until the end when a class is not closed', () => {
            const namespaces = parseOpl(
                'class Group implements Namespace {\n    related: {\n        members: User[];\n',
            );

            expect(namespaces).toStrictEqual([
                { name: 'Group', relations: [{ name: 'members', subjects: [{ namespace: 'User' }] }], permissions: [] },
            ]);
        });
    });

    describe('parseOpl relations', () => {
        it('should ignore relations and permissions written in comments', () => {
            const source = `
                class Group implements Namespace {
                    related: {
                        // old: Role[];
                        /* legacy: User[];
                           removed: User[]; */
                        members: User[]; // Not SubjectSet<Group, "members">[]
                    };
                }`;

            const [group] = parseOpl(source);

            expect(group.relations).toStrictEqual([{ name: 'members', subjects: [{ namespace: 'User' }] }]);
        });

        it('should accept a trailing comma, semicolon or nothing', () => {
            const source = `
                class Group implements Namespace {
                    related: {
                        comma: User[],
                        semicolon: User[];
                        nothing: User[]
                    }
                }`;

            const [group] = parseOpl(source);

            expect(group.relations.map(({ name }) => name)).toStrictEqual(['comma', 'semicolon', 'nothing']);
            expect(group.relations.every(({ subjects }) => subjects[0].namespace === 'User')).toBe(true);
        });

        it('should read quoted names', () => {
            const source = `
                class Application implements Namespace {
                    related: {
                        "app.use": Role[];
                        'app.audit': Role[];
                    };
                }`;

            const [application] = parseOpl(source);

            expect(application.relations.map(({ name }) => name)).toStrictEqual(['app.use', 'app.audit']);
        });

        it('should read unions of types and subject sets', () => {
            const source = `
                class Resource implements Namespace {
                    related: {
                        owners: (User | ServiceAccount)[];
                        editors: SubjectSet<Group, "members">[];
                        viewers: (User | SubjectSet<Role, 'members_user'>)[];
                    };
                }`;

            const [resource] = parseOpl(source);

            expect(resource.relations).toStrictEqual([
                { name: 'owners', subjects: [{ namespace: 'User' }, { namespace: 'ServiceAccount' }] },
                { name: 'editors', subjects: [{ namespace: 'Group', relation: 'members' }] },
                {
                    name: 'viewers',
                    subjects: [{ namespace: 'User' }, { namespace: 'Role', relation: 'members_user' }],
                },
            ]);
        });
    });

    describe('parseOpl permissions', () => {
        it('should read the keys of permits, not the calls inside them', () => {
            const source = `
                class Group implements Namespace {
                    related: {
                        members: User[];
                    };

                    permits = {
                        isMember: (ctx: Context): boolean => this.related.members.includes(ctx.subject),
                        "can.view": (ctx: Context): boolean => this.permits.isMember(ctx),
                        'can.edit': (ctx) => this.permits.isMember(ctx),
                    };
                }`;

            const [group] = parseOpl(source);

            expect(group.permissions).toStrictEqual(['isMember', 'can.view', 'can.edit']);
            expect(group.relations).toStrictEqual([{ name: 'members', subjects: [{ namespace: 'User' }] }]);
        });
    });

    describe('parseOpl local file', () => {
        it('should read every namespace of ory/namespaces.keto.ts', async () => {
            const source = await readFile(LOCAL_FILE, 'utf8');

            const namespaces = parseOpl(source);

            expect(namespaces.map(({ name }) => name)).toStrictEqual([
                'User',
                'ServiceAccount',
                'Group',
                'Role',
                'Organization',
                'Application',
                'Workspace',
                'Resource',
            ]);
        });

        it('should only accept subjects that are namespaces of the file', async () => {
            const namespaces = parseOpl(await readFile(LOCAL_FILE, 'utf8'));
            const names = namespaces.map(({ name }) => name);

            const subjects = namespaces.flatMap(({ relations }) => relations.flatMap(({ subjects }) => subjects));

            expect(subjects.length).toBeGreaterThan(0);
            expect(subjects.every(({ namespace, relation }) => names.includes(namespace) && !relation)).toBe(true);
        });

        it('should read relations and permissions of groups and organizations', async () => {
            const namespaces = parseOpl(await readFile(LOCAL_FILE, 'utf8'));

            const group = namespaces.find(({ name }) => name === 'Group');
            const organization = namespaces.find(({ name }) => name === 'Organization');

            expect(group).toStrictEqual({
                name: 'Group',
                relations: [
                    { name: 'members_user', subjects: [{ namespace: 'User' }, { namespace: 'ServiceAccount' }] },
                    { name: 'members_group', subjects: [{ namespace: 'Group' }] },
                ],
                permissions: ['isMember'],
            });
            expect(organization?.relations.map(({ name }) => name)).toContain('org.manage_members');
            expect(organization?.permissions).toContain('manageMembers');
        });
    });
});
