import { Request, Response } from 'express';

import { IHTTPController } from '../../../crosscutting/http-server/interfaces/http-controller.interface';

export interface ISessionsController extends IHTTPController {
    list: (req: Request, res: Response) => Promise<void>;
}
