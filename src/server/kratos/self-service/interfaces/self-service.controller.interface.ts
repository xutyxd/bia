import { NextFunction, Request, Response } from 'express';

import { IHTTPController } from '../../../crosscutting/http-server/interfaces/http-controller.interface';

import { EFlowType } from '../enums/flow-type.enum';

export interface ISelfServiceController extends IHTTPController {
    start: (type: EFlowType, req: Request, res: Response, next: NextFunction) => void;
    logout: (req: Request, res: Response) => Promise<void>;
}
