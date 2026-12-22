import { IHTTPMiddleware } from './http-middleware.interface';
import { IHTTPRoute } from './http-route.interface';

export interface IHTTPController {
    path: string;
    routes: IHTTPRoute[];
    subControllers?: IHTTPController[];
    middlewares?: {
        before?: IHTTPMiddleware[];
        after?: IHTTPMiddleware[];
    };
}
