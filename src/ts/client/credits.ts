export interface Credit {
	name: string;
	title: string;
	avatarIndex: number;
	links: string[];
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

export interface PastStaff {
	name: string;
	links?: string[];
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

// The Team
export const CREDITS: Credit[] = [
	// example:
	// {
	// 	name: 'Your name',
	// 	title: 'Your role on the team',
	// 	avatarIndex: 0, // place of the avatar in /assets/images/avatars.jpg
	// 	links: ['https://twitter.com/your_twitter_handle'],
	// },
	{
		name: 'NightlyH',
		title: 'Owner / Programmer',
		avatarIndex: 0,
		links: ['https://twitter.com/nightly_h']
	},
	{
		name: '3aHo3a',
		title: 'Owner / Artist / Programmer',
		avatarIndex: 1,
		links: ['https://gab.com/imnuclearimwild', 'https://twitter.com/imnuclearimwild']
	},
	{
		name: 'Terncode',
		title: 'Programmer',
		avatarIndex: 2,
		links: ['https://twitter.com/terncode']
	},
	{
		name: 'Stripes',
		title: 'Artist',
		avatarIndex: 6	,
		links: ['https://twitter.com/stripesz3bra']
	},
	{
		name: 'Galliard',
		title: 'Artist',
		avatarIndex: 5	,
		links: ['https://twitter.com/JLamapaca']
	},
	{
		name: 'Luka Mynt',
		title: 'Musician',
		avatarIndex: 3	,
		links: ['https://soundcloud.com/luka_mynt']
	}
];

// Game Staff
export const GAMESTAFF: GameStaff[] = [
	{
		name: 'Sunberry',
		title: 'Human Resources / Head Admin',
		avatarIndex: 8,
		links: []
	},
	{
		name: 'Business Dealer',
		title: 'Public Relations / Admin',
		avatarIndex: 10,
		links: []
	},
	{
		name: 'That Peaceful Person',
		title: 'Admin',
		avatarIndex: 9,
		links: []
	},
	{
		name: 'Mellia',
		title: 'Admin',
		avatarIndex: 11,
		links: []
	},

	{
		name: 'Phoneyogurt',
		title: 'Admin',
		avatarIndex: 12,
		links: []
	},

];

export const GAMEMODERATOR: GameModerator[] = [
	{ name: 'Axel', links: [`https://www.twitter.com/AtoliMoonTree`] },
	{ name: 'Pony#1128' },
	{ name: 'Multi', links: [`https://www.twitter.com/multihalocombat`] },
	{ name: 'Shyclone' },
	{ name: 'Starfire' },
	{ name: 'Luna',  links: [`https://twitter.com/OrbitingDaMoon`] },
	{ name: 'PinkChalk ' },
];

export const GAMEOPERATOR: GameOperator[] = [
	{ name: 'DuskieMoo' },
	{ name: 'nertle' },
	{ name: 'Polterghost' },
	{ name: 'ube' },
	{ name: 'pistolparty' },
];

export const PASTSTAFFGROUP: PastStaffGroup[] = [
	{
		group: 'Artists',
		paststaffgroup: [
			{ name: 'Suri Moon', links: ['https://vk.com/cloudy_overcast'] },
			{ name: 'Electron', links: ['https://twitter.com/FR_Electron49'] },
			{ name: 'Makeba', links: ['https://twitter.com/makebazebra'] },
			{ name: '3eLEHblN' },
		],
	}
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
				name: 'Hikikomori#1204',
				title: 'Tables'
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
				title: 'Improved the Velvet Remedy style mane, mane #38, back mane #33, tail #36, improved hood, improved held pizza sprites (deprecated/removed), improved barrels, patterns and animation for tail #37, improved mane #35 and #36',
				links: ['https://vk.com/id446993696']
			},
			{
				name: 'Shizumi Miller',
				title: 'Two pizza slices (deprecated/removed)',
				links: ['https://vk.com/shizumiseiko', 'https://twitter.com/ShiSei_kun']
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
				title: 'Pizza box (pizza sprite deprecated/removed, box kept), spoiled pizza (deprecated/removed), cave entrance (deprecated/removed)',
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
				name: 'Media Smile',
				title: 'Improved bench sprites',
				links: ['https://vk.com/medich666']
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
				links: ['https://twitter.com/DefinitelyACow']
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
				name: 'ube',
				title: 'Manes 62-63, back manes 38-39',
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
				title: 'Let us have body patterns and continually provides us with fixes and updates.'
			},
			{
				name: 'Stubenhocker',
				title: 'Might as well be a dev for us now lets be honest. Continually provides us with fixes, updates and new features'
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
				title: 'Added the ability to sprint and provided us with the base code for pony npcs',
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
