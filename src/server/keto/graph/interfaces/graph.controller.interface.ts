import { Request, Response } from 'express';

import { IHTTPController } from '../../../crosscutting/http-server/interfaces/http-controller.interface';

export interface IGraphController extends IHTTPController {
    get: (req: Request, res: Response) => Promise<void>;
}
