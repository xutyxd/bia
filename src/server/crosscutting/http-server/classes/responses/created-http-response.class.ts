import { HTTPResponse } from './http-response.class';

export class CreatedHTTPResponse<T> extends HTTPResponse<T> {
    constructor(data: T) {
        super(data, {});
        this.code = 201;
    }
}
