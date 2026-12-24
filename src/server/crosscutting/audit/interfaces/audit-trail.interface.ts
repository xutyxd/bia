import { IHTTPController } from '../../http-server/interfaces/http-controller.interface';

export interface IAuditTrail {
    /**
     * Controller that watches the routes of another one that have `audit`. It must be added before it, so it also sees
     * what its middlewares reject
     */
    for: (controller: IHTTPController) => IHTTPController;
}
