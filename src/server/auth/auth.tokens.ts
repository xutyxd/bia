export const AuthTokens = {
    IAuthService: Symbol.for('IAuthService'),
    IMeController: Symbol.for('IMeController'),
    IMySessionsController: Symbol.for('IMySessionsController'),
    IMySessionService: Symbol.for('IMySessionService'),
    IValidateAdmin: Symbol.for('IValidateAdmin'),
    IValidateAdminPage: Symbol.for('IValidateAdminPage'),
    IValidateSession: Symbol.for('IValidateSession'),
} as const;
