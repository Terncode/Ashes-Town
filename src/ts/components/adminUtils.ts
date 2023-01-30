import { Router } from '@angular/router';


export function isAccountId(id: string) {
	return id.length === 24 && /^[A-Fa-f0-9]{24}$/.test(id);
}

export function isModTab(router: Router) {
	return router.url.startsWith('/mods');
}
