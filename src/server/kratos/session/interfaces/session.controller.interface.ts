import { Request, Response } from 'express';

import { IHTTPController } from '../../../crosscutting/http-server/interfaces/http-controller.interface';

export interface ISessionController extends IHTTPController {
    revoke: (req: Request, res: Response) => Promise<void>;
}
