import { ValidateBody } from '../../crosscutting/common/middlewares';

import { profileSave } from '../schemas';

export class AccessProfileValidateBody extends ValidateBody {
    constructor() {
        super(profileSave);
    }
}
