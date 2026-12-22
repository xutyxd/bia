import { HTTPResponse } from './http-response.class';

export class RedirectHTTPResponse extends HTTPResponse<undefined> {
    constructor(url: string) {
        super(undefined, {});
        // 303: the browser must follow it with a GET
        this.code = 303;
        this.headers.push({ key: 'Location', value: url });
        this.headers.push({ key: 'Cache-Control', value: 'no-store' });
    }
}
