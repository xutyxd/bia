import { Request, Response } from 'express';

import { IHTTPController } from '../../../crosscutting/http-server/interfaces/http-controller.interface';

export interface IIdentityRecoveryCodeController extends IHTTPController {
    create: (req: Request, res: Response) => Promise<void>;
}
