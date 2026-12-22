import { clientName } from './client-name.function';

describe('clientName', () => {
    it('should use the id when the client has no name', () => {
        expect(clientName({ clientId: 'portal' })).toBe('portal');
    });

    it('should use the name of the client', () => {
        expect(clientName({ clientId: 'portal', clientName: 'Portal' })).toBe('Portal');
    });
});
