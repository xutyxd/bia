import { parseTuple } from './parse-tuple.function';

describe('parseTuple', () => {
    describe('parseTuple function', () => {
        it.each(['', 'esto no es una tupla', 'Group:devs#members', 'Group#members@id', 'Group:devs#members@Role:'])(
            'should not take %j as a tuple',
            (text) => {
                expect(parseTuple(text)).toBeUndefined();
            },
        );

        it('should read a tuple with a subject id', () => {
            expect(parseTuple(' Group:devs#members_user@097034f5 ')).toStrictEqual({
                namespace: 'Group',
                object: 'devs',
                relation: 'members_user',
                subjectId: '097034f5',
            });
        });

        it('should read a tuple with a subject set', () => {
            expect(parseTuple('Resource:doc#viewers_group@Group:devs#members')).toStrictEqual({
                namespace: 'Resource',
                object: 'doc',
                relation: 'viewers_group',
                subjectSet: { namespace: 'Group', object: 'devs', relation: 'members' },
            });
        });

        it('should read a subject set without relation as the members of the object', () => {
            expect(parseTuple('Resource:doc#viewers_group@Group:devs')?.subjectSet).toStrictEqual({
                namespace: 'Group',
                object: 'devs',
                relation: '',
            });
        });
    });
});
