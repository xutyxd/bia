import { KetoService } from './keto.service';

const CHECK = { namespace: 'Application', object: 'bia', relation: 'configure', subjectId: 'id' };

describe('KetoService', () => {
    const fetchMock = vi.fn();
    const service = new KetoService({ ketoReadUrl: 'http://keto' });

    beforeEach(() => {
        vi.stubGlobal('fetch', fetchMock);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    describe('KetoService check', () => {
        it('should throw when Keto fails', async () => {
            fetchMock.mockResolvedValue(new Response(null, { status: 503 }));

            await expect(service.check(CHECK)).rejects.toThrow('503');
        });

        it.each([[{ allowed: false }], [{}]])('should deny when Keto answers %j', async (body) => {
            fetchMock.mockResolvedValue(Response.json(body));

            await expect(service.check(CHECK)).resolves.toBe(false);
        });

        it('should allow when Keto does', async () => {
            fetchMock.mockResolvedValue(Response.json({ allowed: true }));

            const allowed = await service.check(CHECK);

            expect(allowed).toBe(true);
            expect(fetchMock).toHaveBeenCalledWith(
                'http://keto/relation-tuples/check/openapi?namespace=Application&object=bia&relation=configure&subject_id=id',
            );
        });
    });

    describe('KetoService checkAll', () => {
        it('should throw when Keto fails', async () => {
            fetchMock.mockResolvedValue(new Response(null, { status: 503 }));

            await expect(service.checkAll([CHECK])).rejects.toThrow('503');
        });

        it('should deny what has an error or no answer', async () => {
            fetchMock.mockResolvedValue(
                Response.json({ results: [{ allowed: true }, { allowed: false, error: 'not found' }] }),
            );

            await expect(service.checkAll([CHECK, CHECK, CHECK])).resolves.toStrictEqual([true, false, false]);
        });

        it('should split what does not fit in one call, keeping the order', async () => {
            fetchMock.mockImplementation(async (_url, { body }: { body: string }) => {
                const { tuples } = JSON.parse(body) as { tuples: { subject_id: string }[] };

                return Response.json({ results: tuples.map(({ subject_id }) => ({ allowed: subject_id === '10' })) });
            });

            const allowed = await service.checkAll(
                Array.from({ length: 12 }, (_, index) => ({ ...CHECK, subjectId: `${index}` })),
            );

            expect(fetchMock).toHaveBeenCalledTimes(2);
            expect(allowed.indexOf(true)).toBe(10);
            expect(allowed).toHaveLength(12);
        });
    });
});
