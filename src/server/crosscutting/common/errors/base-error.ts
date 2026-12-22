export class BaseError {
    constructor(
        public message: string,
        public code: string,
        public reason: string,
    ) {}
}
