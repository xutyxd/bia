import { getIdentity } from '@mocks/identity.mock';
import { getIdentityService } from '@mocks/identity-service.mock';
import { getRelationTupleService } from '@mocks/keto-service.mock';

import { RelationTuple, RelationTuplesQuery } from '../../../package';

import { parseTuple } from '../../../ssr/app/admin/keto/functions/parse-tuple.function';
import { tupleText } from '../../../ssr/app/admin/keto/functions/tuple-text.function';

import { UnknownProfileError } from '../errors/unknown-profile.error';

import { AccessService } from './access.service';

const ADA = 'aaaaaaaa-0000-4000-8000-000000000000';
const BEA = 'bbbbbbbb-0000-4000-8000-000000000000';

describe('AccessService', () => {
    const tupleService = getRelationTupleService();
    const identityService = getIdentityService();
    const service = new AccessService({ ketoApplication: 'bia' }, tupleService, identityService);

    /** Keto with some tuples, one per page */
    const answer = (...texts: string[]) => {
        const tuples = texts.map((text) => parseTuple(text)!);

        tupleService.list.mockImplementation(async ({ pageToken, ...query }: RelationTuplesQuery) => {
            const matches = (tuple: RelationTuple) => {
                const { subjectSet, ...rest } = tuple;
                const fields: Record<string, unknown> = {
                    ...rest,
                    subjectSetNamespace: subjectSet?.namespace,
                    subjectSetObject: subjectSet?.object,
                    subjectSetRelation: subjectSet?.relation,
                };

                return Object.entries(query).every(([name, value]) => value === undefined || fields[name] === value);
            };
            const found = tuples.filter(matches);
            const index = Number(pageToken ?? 0);

            return {
                data: found.slice(index, index + 1),
                nextPageToken: index + 1 < found.length ? `${index + 1}` : undefined,
            };
        });
    };
    const texts = (plan: Awaited<ReturnType<AccessService['planIdentity']>>) =>
        plan.map(({ action, tuple }) => `${action} ${tupleText(tuple)}`).sort();

    beforeEach(() => {
        identityService.list.mockReset().mockResolvedValue({
            data: [getIdentity({ id: ADA }), getIdentity({ id: BEA, traits: { username: 'bea' } })],
        });
        identityService.get.mockReset().mockResolvedValue(getIdentity());
        tupleService.patch.mockReset();
    });

    describe('AccessService get', () => {
        it('should have every area although nobody has anything', async () => {
            answer();

            const { areas, profiles, administrators } = await service.get();

            expect(areas.map(({ area }) => area)).toStrictEqual([
                'identities',
                'sessions',
                'messages',
                'clients',
                'consents',
                'keys',
                'trusted-issuers',
                'tokens',
                'tuples',
            ]);
            expect(areas[0]).toStrictEqual({
                area: 'identities',
                object: 'bia/identities',
                levels: ['view', 'manage', 'grant'],
                grants: [],
                parents: [],
            });
            expect(areas[2].levels).toStrictEqual(['view', 'grant']);
            expect({ profiles, administrators }).toStrictEqual({ profiles: [], administrators: [] });
            expect(identityService.list).not.toHaveBeenCalled();
        });

        it('should say who has each area, and by its name', async () => {
            answer(
                `Resource:bia/clients#viewers_user@${ADA}`,
                `Resource:bia/clients#viewers_user@${ADA}`,
                'Resource:bia/clients#editors_user@robot',
                'Resource:bia/clients#editors_group@Group:support',
                'Resource:bia/clients#owners_role@Role:bia/support',
                'Resource:bia/clients#viewers_role@Role:sales',
                'Resource:bia/clients#parents@Resource:bia',
            );

            const { areas } = await service.get(['clients']);

            expect(areas).toHaveLength(1);
            expect(areas[0].grants).toStrictEqual([
                { level: 'view', holder: { identity: { id: ADA, name: 'ada@example.com' } } },
                { level: 'manage', holder: { identity: { id: 'robot', name: undefined } } },
                { level: 'manage', holder: { subject: 'Group:support' } },
                { level: 'grant', holder: { profile: 'support' } },
                { level: 'view', holder: { subject: 'Role:sales' } },
            ]);
            expect(areas[0].parents).toStrictEqual(['Resource:bia']);
            expect(identityService.list).toHaveBeenCalledWith({ ids: [ADA] });
        });

        it('should have the profiles and the administrators', async () => {
            answer(
                'Resource:bia/clients#viewers_role@Role:bia/support',
                'Resource:bia/clients#editors_role@Role:bia/support',
                'Resource:bia/keys#viewers_role@Role:bia/audit',
                `Role:bia/support#members_user@${BEA}`,
                'Role:bia/support#members_group@Group:support',
                'Application:bia#app.configure@Role:bia-admin',
                `Role:bia-admin#members_user@${ADA}`,
            );

            const { profiles, administrators } = await service.get();

            expect(profiles).toStrictEqual([
                { name: 'audit', levels: { keys: 'view' }, members: [] },
                {
                    name: 'support',
                    levels: { clients: 'manage' },
                    members: [{ identity: { id: BEA, name: 'bea' } }, { subject: 'Group:support' }],
                },
            ]);
            expect(administrators).toStrictEqual([{ identity: { id: ADA, name: 'ada@example.com' } }]);
        });

        it('should not tell the profiles nor the administrators to who only has some areas', async () => {
            answer(
                'Resource:bia/clients#viewers_role@Role:bia/support',
                'Application:bia#app.configure@Role:bia-admin',
                `Role:bia-admin#members_user@${ADA}`,
            );

            const { profiles, administrators } = await service.get(['clients']);

            expect({ profiles, administrators }).toStrictEqual({ profiles: [], administrators: [] });
        });
    });

    describe('AccessService search', () => {
        it('should only give the id and the name', async () => {
            await expect(service.search('a')).resolves.toStrictEqual([
                { id: ADA, name: 'ada@example.com' },
                { id: BEA, name: 'bea' },
            ]);
            expect(identityService.list).toHaveBeenCalledWith({ search: 'a' });
        });
    });

    describe('AccessService planIdentity', () => {
        it('should only change the areas it is told', async () => {
            answer(
                `Resource:bia/clients#viewers_user@${ADA}`,
                `Resource:bia/keys#viewers_user@${ADA}`,
                `Resource:bia/tokens#viewers_user@${ADA}`,
            );

            const plan = await service.planIdentity(ADA, { levels: { clients: 'manage', keys: 'none' } });

            expect(texts(plan)).toStrictEqual([
                `delete Resource:bia/clients#viewers_user@${ADA}`,
                `delete Resource:bia/keys#viewers_user@${ADA}`,
                `insert Resource:bia/clients#editors_user@${ADA}`,
            ]);
        });

        it('should give and take profiles, and leave the roles of other applications', async () => {
            answer(
                `Role:bia/audit#members_user@${ADA}`,
                `Role:bia/keep#members_user@${ADA}`,
                `Role:shop/admin#members_user@${ADA}`,
                'Resource:bia/clients#viewers_role@Role:bia/support',
            );

            const plan = await service.planIdentity(ADA, { profiles: ['keep', 'support'] });

            expect(texts(plan)).toStrictEqual([
                `delete Role:bia/audit#members_user@${ADA}`,
                `insert Role:bia/support#members_user@${ADA}`,
            ]);
        });

        it('should not give a profile that does not exist', async () => {
            answer();

            await expect(service.planIdentity(ADA, { profiles: ['admin'] })).rejects.toBeInstanceOf(
                UnknownProfileError,
            );
        });

        it('should not give anything to who does not exist, but take it away', async () => {
            const error = new Error('404');
            identityService.get.mockRejectedValue(error);
            answer(`Resource:bia/clients#viewers_user@${ADA}`);

            await expect(service.planIdentity(ADA, { levels: { keys: 'view' } })).rejects.toBe(error);
            await expect(service.planIdentity(ADA, { levels: { clients: 'none' } })).resolves.toHaveLength(1);
        });
    });

    describe('AccessService planProfile', () => {
        it('should replace every area, and leave what it gives in other places', async () => {
            answer(
                'Resource:bia/clients#viewers_role@Role:bia/support',
                'Resource:bia/keys#editors_role@Role:bia/support',
                'Resource:docs#viewers_role@Role:bia/support',
            );

            const plan = await service.planProfile('support', { clients: 'grant', tokens: 'view' });

            expect(texts(plan)).toStrictEqual([
                'delete Resource:bia/clients#viewers_role@Role:bia/support',
                'delete Resource:bia/keys#editors_role@Role:bia/support',
                'insert Resource:bia/clients#owners_role@Role:bia/support',
                'insert Resource:bia/tokens#viewers_role@Role:bia/support',
            ]);
        });
    });

    describe('AccessService planProfileDeletion', () => {
        it('should delete everything that names it, once', async () => {
            answer(
                'Resource:bia/clients#viewers_role@Role:bia/support',
                'Resource:bia/clients#viewers_role@Role:bia/support',
                'Resource:docs#viewers_role@Role:bia/support',
                `Role:bia/support#members_user@${ADA}`,
                `Role:bia/audit#members_user@${ADA}`,
            );

            expect(texts(await service.planProfileDeletion('support'))).toStrictEqual([
                'delete Resource:bia/clients#viewers_role@Role:bia/support',
                'delete Resource:docs#viewers_role@Role:bia/support',
                `delete Role:bia/support#members_user@${ADA}`,
            ]);
        });
    });

    describe('AccessService apply', () => {
        it('should make every change at once, and nothing without changes', async () => {
            const changes = [{ action: 'insert' as const, tuple: parseTuple('Group:a#members_user@ada')! }];

            await service.apply([]);
            expect(tupleService.patch).not.toHaveBeenCalled();

            await service.apply(changes);
            expect(tupleService.patch).toHaveBeenCalledExactlyOnceWith(changes);
        });
    });
});
