import { ValidateParams } from '../../crosscutting/common/middlewares';

import { profileParams } from '../schemas';

export class AccessProfileValidateParams extends ValidateParams {
    constructor() {
        super(profileParams);
    }
}
