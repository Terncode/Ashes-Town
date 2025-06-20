export interface Credit {
	name: string;
	title: string;
	avatarIndex: number;
	links: string[];
	decorated?: boolean;
}

export interface GameStaff {
	name: string;
	title: string;
	avatarIndex: number;
	links?: string[];
}

export interface GameModerator {
	name: string;
	links?: string[];
}

export interface GameOperator {
	name: string;
	links?: string[];
}

export interface QualityAssurance {
	name: string;
	links?: string[];
}

export interface MapDeveloper {
	name: string;
	links?: string[];
}

export interface PastStaff {
	name: string;
	links?: string[];
	decorated?: boolean;
}

export interface PastStaffGroup {
	group: string;
	paststaffgroup: PastStaff[];
}


export interface Contributor {
	name: string;
	title?: string;
	links?: string[];
}

export interface Contributors {
	group: string;
	contributors: Contributor[];
}

export interface OGContributor {
	name: string;
	title?: string;
	links?: string[];
}

export interface OGContributors {
	group: string;
	OGcontributors: OGContributor[];
}

export const CREDITS: Credit[] = [
	{
		name: 'NightlyH',
		title: 'Project Lead / Programmer',
		avatarIndex: 0,
		links: ['https://twitter.com/nightly_h']
	},
	{
		name: 'Animal Cracker Raider',
		title: 'Co Project Lead',
		avatarIndex: 1,
		links: []
	},
	/*{
		name: 'Terncode',
		title: 'Lead Programmer',
		avatarIndex: 11,
		links: ['https://twitter.com/terncode'],
		decorated: true
	},*/
	{
		name: 'GhastlyExists',
		title: 'Lead Artist',
		avatarIndex: 5,
		links: ['https://twitter.com/GhastlyExists']
	},
	{
		name: 'Mellia',
		title: 'Human Resources',
		avatarIndex: 8,
		links: []
	},
	{
		name: 'sockz',
		title: 'Artist',
		avatarIndex: 6,
		links: ['https://twitter.com/nyansockz']
	},
	{
		name: 'Soa',
		title: 'Artist',
		avatarIndex: 12,
		links: []
	},
	{
		name: 'BlueCloudious',
		title: 'Artist',
		avatarIndex: 14,
		links: []
	},
	{
		name: 'Stormtrooper',
		title: 'Musician',
		avatarIndex: 13	,
		links: []
	},
	{
		name: 'Nic2121',
		title: 'PR Manager',
		avatarIndex: 7,
		links: []
	},
];

// Game Staff
export const GAMESTAFF: GameStaff[] = [
	{
		name: 'sockz',
		title: 'Senor Admin',
		avatarIndex: 15,
		links: []
	},
	{
		name: 'Shyclone',
		title: 'Admin',
		avatarIndex: 9,
		links: []
	},
	{
		name: 'Axel',
		title: 'Admin',
		avatarIndex: 4,
		links: []
	},
	{
		name: 'Luna',
		title: 'Admin',
		avatarIndex: 10,
		links: [`https://twitter.com/OrbitingDaMoon`]
	},
	{ 
		name: 'FuzzySticks',
		title: 'Admin',
		avatarIndex: 16,
		links: [`https://twitter.com/FuzzierSticks`]
	},
];

export const GAMEMODERATOR: GameModerator[] = [
	{ name: 'Eve' },
	{ name: 'Muzaka' },
	{ name: 'Starcast Eclipse' },
];

export const GAMEOPERATOR: GameOperator[] = [
];

export const QUALITYASSURANCE: QualityAssurance[] = [
	{ name: 'emmya' },
	{ name: 'Sunberry' },
	{ name: 'Starcast Eclipse' },
];

export const MAPDEVELOPER: MapDeveloper[] = [
	{ name: 'Animal Cracker Raider' },
	{ name: 'Slade' },
	{ name: 'Eve' },
	{ name: 'Nic2121' },
	{ name: 'FuzzySticks' },
	{ name: 'Starcast Eclipse' },
];

export const PASTSTAFFGROUP: PastStaffGroup[] = [
	{
		group: 'Programmers',
		paststaffgroup: [
			{ name: '3aHo3a', decorated: false },
		],
	},
	{
		group: 'Artists',
		paststaffgroup: [
			{ name: 'Electron', links: ['https://twitter.com/FR_Electron49'] },
			{ name: 'Suri Moon', links: ['https://vk.com/cloudy_overcast'] },
			{ name: 'Makeba', links: ['https://twitter.com/makebazebra'] },
			{ name: '3eLEHblN' },
			{ name: 'Galliard', links: ['https://twitter.com/JLamapaca'] },
			{ name: '3aHo3a', decorated: false },
			{ name: 'Stripes', links: ['https://twitter.com/stripesz3bra'] },
		],
	},
	{
		group: 'Musician',
		paststaffgroup: [
			{ name: 'Luka Mynt', links: ['https://soundcloud.com/luka_mynt'] },
		],
	},
];

export const OGCONTRIBUTORS: OGContributors[] = [
	{
		group: 'PT Programmers',
		OGcontributors: [
			{ name: 'Industrialice' },
			{ name: 'Stubenhocker' },
		],
	},
	{
		group: 'PT Artists',
		OGcontributors: [
			{ name: 'Shino', links: ['https://www.deviantart.com/shinodage'] },
			{ name: 'ChiraChan', links: ['https://www.deviantart.com/chiramii-chan', 'https://chirachan-art.tumblr.com/'] },
			{ name: 'Goodly', links: ['https://www.deviantart.com/goodlyay'] },
			{ name: 'TioRafaJP', links: ['https://www.deviantart.com/tiorafajp', 'https://www.youtube.com/user/RafaelJP2'] },
			{ name: 'ShareMyShipment', links: ['https://www.deviantart.com/sharemyshipment'] },
			{ name: 'Velenor' },
			{ name: 'Meno', links: ['https://twitter.com/menojar', 'https://www.deviantart.com/menojar'] },
			{ name: 'OtakuAP', links: ['https://www.deviantart.com/otakuap'] },
			{ name: 'Disastral' },
			{ name: 'CyberPon3', links: ['https://twitter.com/CyberPon3'] },
			{ name: 'Paulpeoples', links: ['https://www.deviantart.com/paulpeopless'] },
			{ name: 'Velvet-Frost', links: ['https://www.deviantart.com/velvet-frost'] },
			{ name: 'Jet7Wave', links: ['https://www.deviantart.com/jetwave'] },
			{ name: 'Lalieri', links: ['https://lalieri.tumblr.com/'] },
			{ name: 'Ruef-bae', links: ['https://www.deviantart.com/ruef-bae'] },
			{ name: 'Alchemist3rd' },
			{ name: 'Firecracker' },
			{ name: 'ZippySqrl', links: ['https://www.deviantart.com/zippysqrl'] },
			{ name: 'Karnel333' },
			{ name: 'Wellfugzee' },
			{ name: 'ScribblesHeart', links: ['https://www.deviantart.com/scribblesdesu'] },
			{ name: 'dsp2003', links: ['https://dsp2003.tumblr.com/', 'http://www.deviantart.com/dsp2003'] },
			{ name: 'MysticBlare', links: ['https://twitter.com/MysticBlare'] },
			{ name: 'Towmacow Waffles', links: ['https://www.deviantart.com/towmacowwaffles'] },
			{ name: 'OrchidPony', links: ['https://www.deviantart.com/orchidpony'] },
			{ name: 'Cherry Cerise', links: ['https://www.deviantart.com/cherryceriseart'] },
			{ name: 'RADIOstations', links: ['https://twitter.com/stagbeeble'] },
			{ name: 'Ultimate Fluff' },
			{ name: 'SC', links: ['https://0somecunt0.tumblr.com/tagged/sfw'] },
			{ name: 'SailorDolpin', links: ['https://vk.com/id324582699'] },
			{ name: 'Deeraw', links: ['https://www.deviantart.com/deerdraw', 'https://twitter.com/TheOnlyDeeraw'] },
			{ name: 'Aviivix' },
			{ name: 'SnowFl8keAnge1' },
		],
	},
];


export const ARTISTS: Contributors[] = [
	{
		group: 'Artists',
		contributors: [
			{
				name: 'Agnar West',
				title: 'Alien blaster / blood-nap / cola bottle / energy rifle / figaro',
				links: ['https://twitter.com/AgnarWest']
			},
			{
				name: 'NightSong Dreams#3631',
				title: 'Boxes'
			},
			{
				name: 'ClothierEdward',
				title: 'Stable painting'
			},
			{
				name: 'RiverSpirits',
				title: 'Static prosthetic limbs'
			},
			{
				name: 'Lina Restr',
				title: 'Improved the Velvet Remedy style mane, mane #38, back mane #33, tail #36, improved hood, improved barrels, patterns and animation for tail #37, improved mane #35 and #36',
				links: ['https://vk.com/id446993696']
			},
			{
				name: 'Лама',
				title: 'Facemarkings #16, #17, #18, #19',
				links: ['https://vk.com/wellnicewell']
			},
			{
				name: 'KannaKiller',
				title: 'Hairstyle #37, tail #35, mane #39, back mane #34, tail #37',
				links: ['https://vk.com/ava_crystal', 'https://www.deviantart.com/kannakiller', 'https://twitter.com/killer_kanna']
			},
			{
				name: 'Buzzo Buttfart',
				title: 'Jacket (chest item #10), unexploded bomb',
				links: ['https://vk.com/bl00dforsex']
			},
			{
				name: 'Kriss Sandie',
				title: 'Pizza box (pizza sprite deprecated/removed, box kept)',
				links: ['https://twitter.com/krisssandie', 'https://www.youtube.com/channel/UC4CnxzNjJb3oi87U4kQ-7Cw']
			},
			{
				name: 'phoneyogurt#3070',
				title: 'Clipboard, syringes, sink, deathclaw horns and skull hats',
				links: ['https://www.instagram.com/phoneyogurt/']
			},
			{
				name: 'Марк Евсеев',
				title: 'Idea and sprites for bottles being placed on holdable bowls',
				links: ['https://vk.com/evseevmarksh']
			},
			{
				name: 'Alouis',
				title: 'Bottled lemonade, "Sugar Bomb" and "Drapis"',
				links: ['https://twitter.com/alouisvin']
			},
			{
				name: 'Spunky Paintjob',
				title: 'Saloon pool table, pool cue, darts target',
			},
			{
				name: 'СТАМИНА',
				title: 'Laser rifle for battle saddle',
				links: ['https://vk.com/ctamina']
			},
			{
				name: 'Wrenn / homebound#2730',
				title: '"Evergrain" drink',
			},
			{
				name: 'wasabiii',
				title: 'Mane #40, back mane #35',
				links: ['https://vk.com/id491037682']
			},
			{
				name: 'Ketsu',
				title: 'Water dispenser glass idea',
				links: ['https://vk.com/id243435522']
			},
			{
				name: 'Pixel Rose',
				title: 'Tiled floor inside the sewers',
				links: ['https://vk.com/pixelrosestudio', 'https://twitter.com/pixelroseartist']
			},
			{
				name: 'Winter#0174',
				title: 'Kirin horn',
			},
			{
				name: 'DefinitelyACow',
				title: 'HAM radio set, big radio',
				links: ['https://instagram.com/definitely_a_cow']
			},
			{
				name: 'Awokens',
				title: 'Ranger hat (hat #61), battle saddle brush gun (gun #39), radio backpack (waist #17)',
				links: ['https://vk.com/id154306265']
			},
			{
				name: 'Lime Mint',
				title: 'Improved mane #56',
				links: ['https://vk.com/lememente']
			},
			{
				name: 'sockz',
				title: 'Manes 62-63-65-66, back manes 38-39-42',
			},
			{
				name: 'Delly',
				title: 'Tiny potted/weapon Christmas trees, vertical Motel sign, park vertical stone bridge, Coltscouts wooden horizontal bridge, improved baseball bats, improved workbench sprites, improved wrench, improved screwdriver, improved crowbar, improved ducttape',
			},
			{
				name: 'genosseausddr',
				title: 'Officer cap (#63)',
			},
			{
				name: 'LimeMint',
				title: 'Improved drink sprites',
			},
			{
				name: 'FuzzySticks',
				title: 'Mane 69',
			},
			{
				name: 'Acacia Burroughs',
				title: 'Kirin horn 17',
			},
			{
				name: 'fiveshaftspv',
				title: 'Kirin horn 20',
			},
			{
				name: 'jpodtm',
				title: 'Tail 56',
			},
			{
				name: 'pysiss',
				title: 'Antlers 21-24',
			},
			{
				name: 'genosseausddr',
				title: 'Cowboy hat/head accessory 24',
			},
			{
				name: 'godviahh',
				title: 'Face pattern 43',
			},
			{
				name: 'Flooper',
				title: 'Spike wristband (Front leg extra 3), Bone armor neck and waist accessories (30, 21), Prosthetic Gryphon wings',
			},
			{
				name: 'TurtleTrash',
				title: 'Cockatrice toys',
			},
			{
				name: 'GenosseAusDDR',
				title: 'Neck scarf (neck accessory 31)',
			},
		],
	},
];

export const PROGRAMMERS: Contributors[] = [
	{
		group: 'Programmers',
		contributors: [
			{
				name: 'CyberPon3',
				links: ['https://twitter.com/CyberPon3']
			},
			{
				name: 'Industrialice',
				title: 'Body patterns, various fixes and features'
			},
			{
				name: 'Stubenhocker',
				title: 'Various fixes and features'
			},
			{
				name: 'Kaponyt',
				title: 'Added sorting actions by dragging and dropping, helped with tap-to-look',
				links: ['https://www.facebook.com/kaponyt', 'https://www.deviantart.com/kaponyt', 'https://www.youtube.com/channel/UCGi8DW6yq_nif4ellUcum1g']
			},
			{
				name: 'Thorn Rose',
				links: ['https://github.com/Thorn-Rose']
			},
			{
				name: 'Ori / MM Lead',
				title: 'Added the ability to sprint and provided us with the base code for pony NPCs',
			},
			{
				name: 'ChiraChan',
				title: 'Animated/drew body patterns, provided some action icons and various other improvements',
				links: ['https://www.deviantart.com/chiramii-chan', 'https://chirachan-art.tumblr.com/']
			},
			{
				name: 'Neon',
				title: 'Contributed part of a code for screen effects',
				links: ['https://twitter.com/neonn02']
			}
		],
	},
];
