import { Response } from 'express';
import { vi } from 'vitest';

export function getResponse(locals: Record<string, unknown> = {}): Response {
    const response = {} as { [key in keyof Response]: unknown };

    response.status = vi.fn();
    response.json = vi.fn();
    response.header = vi.fn();
    response.send = vi.fn();
    response.cookie = vi.fn();
    response.redirect = vi.fn();
    response.emit = vi.fn();
    response.sendStatus = vi.fn();
    response.locals = locals;

    return response as Response;
}
