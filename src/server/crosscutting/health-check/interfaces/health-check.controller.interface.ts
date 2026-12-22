import { Request, Response } from 'express';
import { IHTTPController } from '../../http-server/interfaces/http-controller.interface';

export interface IHealthCheckController extends IHTTPController {
    get: (req: Request, res: Response) => void;
}
