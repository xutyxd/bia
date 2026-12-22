import { Request, Response } from 'express';

import { IHTTPController } from '../../../crosscutting/http-server/interfaces/http-controller.interface';

export interface ITokensController extends IHTTPController {
    introspect: (req: Request, res: Response) => Promise<void>;
}
