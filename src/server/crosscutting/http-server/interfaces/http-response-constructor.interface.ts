import { IHTTPContextData } from './http-context-data.interface';
import { IHTTPResponse } from './http-response.interface';

export interface IHTTPResponseContructor {
    new (response: unknown, context: IHTTPContextData): IHTTPResponse<unknown>;
}
