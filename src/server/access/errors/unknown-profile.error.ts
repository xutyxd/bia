export class UnknownProfileError extends Error {
    constructor(profile: string) {
        super(`The profile ${profile} does not exist.`);
    }
}
