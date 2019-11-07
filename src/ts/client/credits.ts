export interface Credit {
	name: string;
	title: string;
	avatarIndex: number;
	links: string[];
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
		title: 'Programmer / Moderator / Owner',
		avatarIndex: 0,
		links: ['https://twitter.com/nightly_h']
	},
	{
		name: '3aHo3a',
		title: 'Artist / Moderator / Owner',
		avatarIndex: 3,
		links: ['']
	},
	{
		name: 'Nova',
		title: 'Artist / Moderator',
		avatarIndex: 1,
		links: ['']
	},
	{
		name: 'Electron',
		title: 'Artist',
		avatarIndex: 2,
		links: ['https://twitter.com/FR_Electron49']
	},
	{
		name: 'Cooper',
		title: 'Moderator',
		avatarIndex: 4,
		links: ['https://twitter.com/btw_incorrupted']
	}
];

export const CONTRIBUTORS: Contributors[] = [
	{
		group: 'Programmers',
		contributors: [
			{ 
				name: 'Stubenhocker',
				title: 'Fixed held items being cropped'
			},
		],
	},
	{
		group: 'Artists',
		contributors: [
			{
				name: 'Makeba',
				title: 'Raider hairstyle 33 & 34 / tailstyle 30 & 31 / Chest jacket 6/ Sparkle Cola / Spiked armor accessory',
				links: ['https://twitter.com/makebazebra']
			},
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
				name: 'Suri Moon#3207',
				title: 'Oven / Pipes / Vent fans / TVs / Monitors'
			},
		],
	},
	{
		group: 'PT Programmers',
		contributors: [
			{ name: 'Industrialice' },
		],
	},
	{
		group: 'PT Artists',
		contributors: [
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
