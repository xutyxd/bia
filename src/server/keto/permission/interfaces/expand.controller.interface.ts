import { Request, Response } from 'express';

import { IHTTPController } from '../../../crosscutting/http-server/interfaces/http-controller.interface';

export interface IExpandController extends IHTTPController {
    expand: (req: Request, res: Response) => Promise<void>;
}
