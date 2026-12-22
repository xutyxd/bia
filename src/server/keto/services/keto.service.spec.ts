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
});
