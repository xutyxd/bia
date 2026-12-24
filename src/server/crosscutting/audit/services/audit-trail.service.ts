import { NextFunction, Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { Session } from '../../../../package';

import { CommonTokens, IEnvironmentService, ILoggerService } from '../../common';
import { BaseError } from '../../common/errors/base-error';
import { clientIp } from '../../common/functions/client-ip.function';
import { IHTTPController } from '../../http-server/interfaces/http-controller.interface';
import { IHTTPResponse } from '../../http-server/interfaces/http-response.interface';
import { IHTTPRoute } from '../../http-server/interfaces/http-route.interface';

import { IAuditDetails } from '../interfaces/audit-details.interface';
import { IAuditTrail } from '../interfaces/audit-trail.interface';
import { AuditAction } from '../types/audit-action.type';

/** Params of the routes, by their name in the logs. The subject of Hydra is the id of an identity */
const TARGETS: Record<string, string> = {
    clientId: 'target_client_id',
    identityId: 'target_identity_id',
    issuerId: 'target_issuer_id',
    kid: 'target_key_id',
    sessionId: 'target_session_id',
    set: 'target_key_set',
    subject: 'target_identity_id',
};

/** Params and headers can be anything when the request is rejected */
const MAX_LENGTH = 512;

const short = (value: unknown) => (typeof value === 'string' ? value.slice(0, MAX_LENGTH) : undefined);

/** Writes who did what, when, from where and how it ended, once it is known */
@injectable()
export class AuditTrail implements IAuditTrail {
    constructor(
        @inject(CommonTokens.ILoggerService) private readonly loggerService: ILoggerService,
        @inject(CommonTokens.IEnvironmentService)
        private readonly environment: Pick<IEnvironmentService, 'auditPersonalData' | 'clientIpHeader'>,
    ) {}

    public for(controller: IHTTPController): IHTTPController {
        return { path: controller.path, routes: this.watched(controller) };
    }

    /** The routes with `audit` of a controller and of the ones below it, flat: their path has every param */
    private watched({ routes, subControllers = [] }: IHTTPController): IHTTPRoute[] {
        return [
            ...routes.flatMap(({ method, path = '', audit }) =>
                audit ? [{ method, path, action: this.watch.bind(this, audit) }] : [],
            ),
            ...subControllers.flatMap((child) =>
                this.watched(child).map((route) => ({ ...route, path: `${child.path}${route.path}` })),
            ),
        ];
    }

    private watch(action: AuditAction, request: Request, response: Response, next: NextFunction) {
        // Express changes them in each router
        const { params, method, path } = request;
        const what = { method, path: short(`${request.baseUrl}${path}`), ...this.targets(params) };

        // When it is answered, not when it is sent: what was done counts although nobody waits for the answer
        response.once('reply', (reply: IHTTPResponse<unknown>) => {
            const outcome = this.outcome(reply);
            const common = { ...this.actor(request, response), ...what, ...outcome };
            const details = (response.locals['audit'] as IAuditDetails[] | undefined) ?? [{}];

            details.forEach((detail) => {
                const event = { ...common, action, ...detail };
                this.loggerService.audit(`${event.action} ${outcome.outcome}`, event);
            });
        });

        next();
    }

    private targets(params: Request['params']) {
        return Object.fromEntries(
            Object.entries(params).flatMap(([name, value]) => (TARGETS[name] ? [[TARGETS[name], short(value)]] : [])),
        );
    }

    /** Without session there is no `actor_id`: nobody knows who it was */
    private actor(request: Request, response: Response) {
        const { id, identity } = (response.locals['session'] ?? {}) as Partial<Session>;

        return {
            actor_id: identity?.id,
            actor_session_id: id,
            ...(this.environment.auditPersonalData && {
                actor_email: identity?.traits['email'] ?? identity?.addresses[0]?.value,
                ip: clientIp(request, this.environment.clientIpHeader),
                user_agent: short(request.headers['user-agent']),
            }),
        };
    }

    private outcome({ code, data }: IHTTPResponse<unknown>) {
        if (code < 400) {
            return { outcome: 'success', status: code };
        }

        const error = data as BaseError | undefined;

        return {
            outcome: code === 401 || code === 403 ? 'denied' : 'failure',
            status: code,
            error_code: error?.code,
            // Kratos quotes in it what it does not accept
            reason: this.environment.auditPersonalData ? short(error?.reason) : undefined,
        };
    }
}
