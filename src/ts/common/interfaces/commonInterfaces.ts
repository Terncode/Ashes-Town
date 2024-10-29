export interface SupporterDict<T> {
	default: T;
	[Level: number]: T;
}


export const enum Season {
	Summer = 1,
	Autumn = 2,
	Winter = 4,
	Spring = 8,
}

export const enum Holiday {
	None,
	Christmas,
	Halloween,
	StPatricks,
	Easter,
	NewYears
}

export const enum Weather {
	None,
	Rain,
	RadStorm,
	Fog,
	AutumnWind,
	Snow,
	Blizzard,
}


export const enum MapType {
	None,
	Island,
	House,
	Cave,
	Stable,
	Sewers,
	Saloon,
	Interior,
}

export interface ClientLoaderDataObject {
	src: string;
	size: number;
}

export interface ClientLoaderData {
	length: number;
	scripts: ClientLoaderDataObject[];
	audio?: ClientLoaderDataObject[];
}
