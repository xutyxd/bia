import { Request } from 'express';

export function getRequest({
    headers = {},
    params = {},
    query = {},
    body = {},
    method = 'GET',
    path = '/',
    originalUrl = undefined as string | undefined,
} = {}): Request {
    const request = {} as { -readonly [key in keyof Request]: unknown };

    request.headers = headers;
    request.params = params;
    request.query = query;
    request.body = body;
    request.method = method;
    request.path = path;
    request.originalUrl = originalUrl ?? path;

    return request as Request;
}
