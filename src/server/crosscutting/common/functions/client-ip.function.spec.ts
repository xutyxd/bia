import { Request } from 'express';

import { clientIp } from './client-ip.function';

describe('clientIp', () => {
    const getRequest = (headers: Request['headers'] = {}) =>
        ({ headers, socket: { remoteAddress: '::ffff:10.0.0.1' } }) as Request;

    it('should use the connection, whatever the headers say', () => {
        expect(clientIp(getRequest({ 'x-forwarded-for': '1.2.3.4' }))).toBe('10.0.0.1');
    });

    it('should use the header of the proxy', () => {
        expect(clientIp(getRequest({ 'cf-connecting-ip': '2001:db8::1' }), 'cf-connecting-ip')).toBe('2001:db8::1');
    });

    it('should only trust the last one of a list', () => {
        expect(clientIp(getRequest({ 'x-forwarded-for': '6.6.6.6, 1.2.3.4' }), 'x-forwarded-for')).toBe('1.2.3.4');
    });

    it.each([undefined, 'not an ip'])('should use the connection when the header is %s', (value) => {
        expect(clientIp(getRequest({ 'x-real-ip': value }), 'x-real-ip')).toBe('10.0.0.1');
    });
});
