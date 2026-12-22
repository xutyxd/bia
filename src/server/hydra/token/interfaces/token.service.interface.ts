import { IntrospectedToken, TokenIntrospection } from '../../../../package';

export interface ITokenService {
    introspect: (request: TokenIntrospection) => Promise<IntrospectedToken>;
}
