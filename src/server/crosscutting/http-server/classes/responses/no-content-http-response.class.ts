import { HTTPResponse } from './http-response.class';

export class NoContentHTTPResponse extends HTTPResponse<undefined> {
    constructor() {
        super(undefined, {});
        this.code = 204;
    }
}
