export const AuthTokens = {
    IAuthService: Symbol.for('IAuthService'),
    IMeController: Symbol.for('IMeController'),
    IMySessionsController: Symbol.for('IMySessionsController'),
    IMySessionService: Symbol.for('IMySessionService'),
    IValidatePermission: Symbol.for('IValidatePermission'),
    IValidateSession: Symbol.for('IValidateSession'),
    IValidateTarget: Symbol.for('IValidateTarget'),
} as const;
