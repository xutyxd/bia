import { Request } from 'express';
import { isIP } from 'node:net';

/**
 * Address of who makes the request. Behind a proxy only its header knows it, and anyone can send one: it is only read
 * when `CLIENT_IP_HEADER` says so, and of a list (`X-Forwarded-For`) only the last, the one our own proxy added
 */
export function clientIp({ headers, socket }: Pick<Request, 'headers' | 'socket'>, header?: string) {
    const value = header && [headers[header]].flat().join(',').split(',').pop()?.trim();

    if (value && isIP(value)) {
        return value;
    }

    return socket.remoteAddress?.replace(/^::ffff:/, '');
}
