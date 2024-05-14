import { Method } from 'ag-sockets/dist/browser';
import { ModelTypes } from './interfaces/adminInterfaces';

export interface ClientUpdate {
	type: ModelTypes;
	id: string;
	update: any;
}

export class ClientAdminActionsTemplate {
	connected() {}
	disconnected() {}
	@Method()
	updates(_updates: ClientUpdate[]) {}
}
