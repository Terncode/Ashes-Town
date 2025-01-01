import { Holiday } from '../../../common/interfaces/commonInterfaces';
import { MapPoint, MinimapDetailsServer } from '../../../common/interfaces/interfaces';
import { point } from '../../../common/utils';
import { compact } from '../../../lodash';

export function minimapMainDef() {
	return (x: number | undefined, y: number | undefined, holiday: Holiday): MinimapDetailsServer => {
		return {
			details: {
				name: 'main',
				regionsX: 44,
				regionsY: 36,
				enforcePoint: x !== undefined && y !== undefined ? point(x, y) : undefined,
				points: compact([
					{ name: 'Sewers', type: MapPoint.Sewers, x: 141.2, y: 81.2 }, //near saloon
					{ name: 'Sewers', type: MapPoint.Sewers, x: 184.2, y: 37.5 }, //near Caps
					{ name: 'Sewers', type: MapPoint.Sewers, x: 301.4, y: 119.5 }, //highway
					{ name: 'Sewers', type: MapPoint.Sewers, x: 278, y: 220.5 }, //cross-section
					{ name: 'Sewers', type: MapPoint.Sewers, x: 136.8, y: 225.7}, //near raider
					{ name: 'Sewers', type: MapPoint.Sewers, x: 71.5, y: 153.5 }, //near docks

					{ name: 'Camp', type: MapPoint.Camp, x: 103, y: 128 }, //under saloon
					{ name: 'Camp', type: MapPoint.Camp, x: 14, y: 238 }, //bottomleft
					{ name: 'Camp', type: MapPoint.Camp, x: 136, y: 280 }, //sole raider
					{ name: 'Camp', type: MapPoint.Camp, x: 152.76, y: 11.2 }, //mountain town
					{ name: 'Camp', type: MapPoint.Camp, x: 130.5, y: 82 }, //moved to saloon
					{ name: 'Camp', type: MapPoint.Camp, x: 340.5, y: 254.8 }, //bottom right raider camp, big
					{ name: 'Camp', type: MapPoint.Camp, x: 306.6, y: 281.8 }, //near bottom right raider camp, small
					{ name: 'Camp', type: MapPoint.Camp, x: 307, y: 202 }, //near cross-section
					{ name: 'Coltscouts Camp', type: MapPoint.Camp, x: 182, y: 109 }, //center, coltscouts

					{ name: 'Saloon\nWhiskey Shot [Trader]', type: MapPoint.Saloon, x: 104, y: 81 },
					{ name: 'Party House', type: MapPoint.PartyHouse, x: 237, y: 25 },
					{ name: 'Police Patrol Station', type: MapPoint.Jail, x: 306.2, y: 35 },
					{ name: 'Nitro Express [Trader]', type: MapPoint.Nitro, x: 106, y: 24 },
					{ name: 'Copper Caps [Trader]', type: MapPoint.Caps, x: 171.9, y: 16 },
					{ name: 'Party Island', type: MapPoint.PartyIsland, x: 81, y: 97 },
					{ name: 'Bridge', type: MapPoint.Bridge, x: 35.6, y: 271 },
					{ name: 'Park', type: MapPoint.Park, x: 260, y: 108 },
					{ name: 'Spawn', type: MapPoint.Spawn, x: 159, y: 51 },
					{ name: 'Docks', type: MapPoint.Docks, x: 38.1, y: 185 },
					{ name: 'Military Base', type: MapPoint.MilitaryBase, x: 42, y: 15 },
					{ name: 'Graveyard', type: MapPoint.GraveyardSaloon, x: 138, y: 137.9 },
					{ name: 'Raiders', type: MapPoint.Raiders, x: 130, y: 202 },
					{ name: 'Ghouls', type: MapPoint.Ghouls, x: 12, y: 131.9 },
					{ name: 'Farm', type: MapPoint.Farm, x: 347, y: 76.2 },
					{ name: 'Electro Station', type: MapPoint.ElectroStation, x: 191, y: 206.8 },
					{ name: 'Graveyard', type: MapPoint.GraveyardPark, x: 260, y: 174.2 },
					{ name: 'Interior', type: MapPoint.HouseInterior, x: 90.9, y: 108 }, //under saloon camp
					{ name: 'Interior', type: MapPoint.HouseInterior, x: 345, y: 172 }, //farms house
					{ name: 'Stable 49\nPing-Pong [Trader]\nMuffin Time [Trader]\nMehanika [Trader]',
						type: MapPoint.Stable, x: 14.6, y: 57.7 },
					{ name: 'Train Station', type: MapPoint.TrainStation, x: 264.5, y: 254 }, //under saloon
					{ name: 'Motel Room', type: MapPoint.Motel, x: 245, y: 27 }, //bottom floor room 2
					{ name: 'Motel Room', type: MapPoint.Motel, x: 248, y: 27 }, //bottom floor room 3
					{ name: 'Motel Room', type: MapPoint.Motel, x: 254, y: 25 }, //top floor room 1
					holiday === Holiday.Halloween && { name: 'Boss Event', type: MapPoint.Special, x: 245, y: 39 },
					holiday === Holiday.NewYears && { name: 'Boss Event', type: MapPoint.Special, x: 182, y: 137 },
				])
			},
			reGen: minimapMainDef(),
		};
	};
}

export const mainMinimapMap = minimapMainDef();

