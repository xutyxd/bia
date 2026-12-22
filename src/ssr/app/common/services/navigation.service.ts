import { DOCUMENT, inject, Injectable } from '@angular/core';

/** Navigations that leave Angular: the server redirects them to Kratos */
@Injectable({ providedIn: 'root' })
export class NavigationService {
    private readonly location = inject(DOCUMENT).location;

    public toLogin(path = `${this.location.pathname}${this.location.search}`) {
        const params = new URLSearchParams({ return_to: `${this.location.origin}${path}` });

        this.toServer(`/login?${params}`);
    }

    public toServer(url: string) {
        this.location.assign(url);
    }
}
