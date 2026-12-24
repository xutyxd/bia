import { AsyncLocalStorage } from 'node:async_hooks';

export interface IRequestContext {
    requestId: string;
}

/** Request being answered, so any line written meanwhile can say which one it belongs to */
export const requestContext = new AsyncLocalStorage<IRequestContext>();
