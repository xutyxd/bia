import { ErrorHTTPResponse } from '../../http-server/classes/responses/error-http-response.class';

export interface IOryErrorService {
    toResponse: (error: unknown) => Promise<ErrorHTTPResponse>;
}
