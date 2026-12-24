/** Hydra goes on through its own address, which has the application the user is going to */
export function redirectClient(redirectTo: string) {
    return (URL.canParse(redirectTo) && new URL(redirectTo).searchParams.get('client_id')) || undefined;
}
