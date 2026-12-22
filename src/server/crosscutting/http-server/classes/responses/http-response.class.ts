import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

import { Response } from 'express';

import { IHTTPContextData } from '../../interfaces/http-context-data.interface';
import { IHTTPHeader } from '../../interfaces/http-header.interface';
import { IHTTPResponse } from '../../interfaces/http-response.interface';

export class HTTPResponse<T> implements IHTTPResponse<T> {
    public code = 200;
    public headers: IHTTPHeader[] = [];

    constructor(
        public data: T,
        context: IHTTPContextData,
    ) {}

    reply(response: Response): Promise<void> | void {
        response.status(this.code);
        this.headers.forEach(({ key, value }) => {
            response.header(key, value);
        });

        if (this.data instanceof Readable) {
            return pipeline(this.data, response);
        }

        response.send(this.data);
    }
}
