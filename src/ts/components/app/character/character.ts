import { Component, OnInit, OnDestroy } from '@angular/core';
import {
	PLAYER_NAME_MAX_LENGTH, PLAYER_DESC_MAX_LENGTH, BLUSH_PREVIEW_TIMEOUT
} from '../../../common/constants';
import {
	PonyInfo, PonyObject, SocialSiteInfo, ColorExtraSet, ColorExtra, CharacterTag,
	PonyEye, Eye, Muzzle,
	Iris, ExpressionExtra
} from '../../../common/interfaces/interfaces';
import { findById, toInt, cloneDeep, delay, clamp } from '../../../common/utils';
import {
	SLEEVED_ACCESSORIES, frontHooves, mergedBackManes, mergedManes, mergedFacialHair,
	mergedMasks, mergedEarAccessories, mergedChestAccessories, mergedFaceAccessories,
	mergedBackAccessories, mergedExtraAccessories, mergedHeadAccessories, SLEEVED_BACK_ACCESSORIES,
	BATTLE_SADDLE, mergedFrontLegAccessories, updateStateHeld, mergedNeckAccessories,
	mergedWaistAccessories,	HIDEABLE_EAR_HAT_ACCESSORY
} from '../../../client/ponyUtils';
import { defaultDrawPonyOptions, PonyState } from '../../../common/ponyHelpers';
import { toPalette, getBaseFill, syncLockedPonyInfo } from '../../../common/ponyInfo';
import * as sprites from '../../../generated/sprites';
import {
	boop, trot, walk, stand, sitDownUp, lieDownUp, fly, flyBug
} from '../../../common/ponyAnimations';
import { drawCanvas } from '../../../graphics/contextSpriteBatch';
import { Model, getPonyTag } from '../../services/model';

import { GameService } from '../../services/gameService';
import { TRANSPARENT, BLACK, blushColor } from '../../../common/colors';
import {
	precompressPony, compressPonyString, decompressPony, decompressPonyString
} from '../../../common/compressPony';
import { drawPony } from '../../../client/ponyDraw';
import { getProviderIcon } from '../../shared/sign-in-box/sign-in-box';
import { faPlay, faLock, faSave, faCode, faInfoCircle } from '../../../client/icons';
import { isFileSaverSupported, createExpression, readFileAsText } from '../../../client/clientUtils';
import { emptyTag, getAvailableTags } from '../../../common/tags';
import { ButtMarkEditorState } from '../../shared/butt-mark-editor/butt-mark-editor';
import { parseColorWithAlpha } from '../../../common/color';
import { definedLocalization } from '../../../client/gameUtils';
import * as lang from '../../../client/localization/langApp';
import { Subscription } from 'rxjs';
import { SettingsService } from '../../services/settingsService';
import { customPrompt } from '../../../client/popups/prompt';
import { BsModalService } from 'ngx-bootstrap/modal';
import { customAlert } from '../../../client/popups/alert';
import { Router } from '@angular/router';
import { saveAs, saveCanvas } from '../../../client/saveAs';
import { canPonyFly } from '../../../common/entities/entityUtils';
import { loadAndInitSpriteSheets } from '../../../client/loadSprites';
import { addTitles, createEyeSprite } from '../../../common/spriteUtils';
const frontHoofTitles = ['', 'Fetlocks', 'Paws', 'Claws', 'Unshorn fetlocks', 'Shorn fetlocks'];
const backHoofTitles = ['', 'Fetlocks', 'Paws', 'Unshorn fetlocks', 'Shorn fetlocks'];
const bodyExtrasTitles = ['', 'Changeling'];
const mergedBodyExtras = (
	sprites.bodyExtrasFront[1], sprites.bodyExtrasOptional[1], sprites.bodyExtrasBehind[1]
);
//const headAccessoriesTitles = ['', 'Foo', 'Foo', 'Foo', ''];

const horns = addTitles(sprites.horns, [
	'None', 'Unicorn horn', 'Short unicorn horn', 'Curved unicorn horn', 'Tiny deer antlers',
	'Short deer antlers', 'Medium deer antlers', 'Large deer antlers', 'Reindeer antlers',
	'Goat horns', 'Ram horns', 'Buffalo horns', 'Moose antlers', 'Bug antenna',
	'Long unicorn horn', 'Ram horns', 'Barbed horns', 'Kirin horn (1)', 'Kirin horn (2)',
	'Kirin horn (3)', ' Large kirin horn', 'Caribon antlers', 'Fallow antlers', 'Elk antlers',
	'Large moose antlers'
]);

const wings = addTitles(sprites.wings[0]!, [
	'None', 'Pegasus wings', 'Bat wings', 'Gryphon wings', 'Bug wings', 'Prosthetic wings',
	'Prosthetic Gryphon wings', 'Nightmare wings', 'Alicorn wings'
]);

const ears = addTitles(sprites.ears, [
	'Regular ears', 'Fluffy ears', 'Long feathered ears', 'Bug ears', 'Short feathered ears',
	'Deer ears', 'Torn regular ears', 'Torn fluffy ears', 'Cut regular ears',
	'Torn feathered ears', 'Torn bug ears', 'Torn short feathered ears', 'Torn deer ears',
	'Ripped feather', 'Folded ears', 'Folded fluffy ears', 'Severed ear', 'Metal ears',
	'Cybernetic ears', 'Donkey ears'
]);

const noses = addTitles(sprites.noses[0], [
	'Pony muzzle', 'Gryphon beak', 'Deer nose', 'Canine muzzle'
]);

//!future titles for existing masks
//const masks = addTitles(sprites.masks, [
//	'None', 'Bandana', 'Hockey mask', 'Welding helmet', 'Respirator', 'Gas mask',
//  'Armored helmet', 'Armored helmet', 'Balaclava',
//	'Skull', 'Skull', 'Balaclava', 'Surgical mask', 'Surgical mask', 'Gas mask',
//  'Gas mask', 'Gas mask', 'Hood', 'Gas mask'
//]);

const flyAnimations = [
	{ ...stand, name: 'fly' }, // none
	fly, // Pegasus wings
	fly, // Bat wings
	fly, // Gryphon wings
	{ ...flyBug, name: 'fly' }, // Bug wings
	fly, // Prosthetic wings'
	fly, // Prosthetic Gryphon wings
	fly, // Nightmare wings
	fly, // Alicorn wings
];

function eyeSprite(e: PonyEye | undefined) {
	return createEyeSprite(e, 0, sprites.defaultPalette);
}

@Component({
	selector: 'character',
	templateUrl: 'character.pug',
	styleUrls: ['character.scss'],
})
export class Character implements OnInit, OnDestroy {
	readonly lang = lang;
	readonly debug = DEVELOPMENT || BETA;
	readonly playIcon = faPlay;
	readonly lockIcon = faLock;
	readonly saveIcon = faSave;
	readonly codeIcon = faCode;
	readonly infoIcon = faInfoCircle;
	readonly maxNameLength = PLAYER_NAME_MAX_LENGTH;
	readonly maxDescLength = PLAYER_DESC_MAX_LENGTH;
	readonly horns = horns;
	readonly manes = mergedManes;
	readonly backManes = mergedBackManes;
	readonly tails = sprites.tails[0];
	readonly wings = wings;
	readonly ears = ears;
	readonly facialHair = mergedFacialHair;
	readonly masks = mergedMasks;
	readonly bodyExtras = addTitles(mergedBodyExtras, bodyExtrasTitles);
	readonly headAccessories = mergedHeadAccessories;
	//readonly headAccessories = addTitles(mergedHeadAccessories, headAccessoriesTitles);
	readonly earAccessories = mergedEarAccessories;
	readonly faceAccessories = mergedFaceAccessories;
	readonly neckAccessories = mergedNeckAccessories;
	readonly frontLegAccessories = mergedFrontLegAccessories;
	readonly backLegAccessories = sprites.backLegAccessories[1];
	readonly frontLegExtraAccessories = sprites.frontLegExtraAccessories[1];
	readonly frontLegArmorAccessories = sprites.frontLegArmorAccessories[1];
	readonly bottomFrontLegArmorAccessories = sprites.bottomFrontLegArmorAccessories[1];
	readonly backLegArmorAccessories = sprites.backLegArmorAccessories[1];
	readonly bottomBackLegArmorAccessories = sprites.bottomBackLegArmorAccessories[1];
	readonly backAccessories = mergedBackAccessories;
	readonly chestAccessories = mergedChestAccessories;
	readonly sleeveAccessories = sprites.frontLegSleeves[1];
	readonly sleeveAccessoriesRight = sprites.frontLegSleeves[1];
	readonly backSleeveAccessories = sprites.backLegSleeves[1];
	readonly waistAccessories = mergedWaistAccessories;
	readonly waistBattleAccessories = sprites.waistBattleAccessories[1];
	readonly waistGunAccessories = sprites.waistGunAccessories[1];
	readonly extraAccessories = mergedExtraAccessories;
	readonly frontHooves = addTitles(frontHooves[1], frontHoofTitles);
	readonly backHooves = addTitles(sprites.backLegHooves[1], backHoofTitles);
	readonly animations = [
		() => stand,
		() => walk,
		() => trot,
		() => boop,
		() => sitDownUp,
		() => lieDownUp,
		() => flyAnimations[this.previewInfo!.wings!.type || 0],
	];
	readonly eyelashes: ColorExtraSet = sprites.eyeLeft[1]!.map(eyeSprite);
	readonly eyesLeft: ColorExtraSet = sprites.eyeLeft.map(e => e && e[0]).map(eyeSprite);
	readonly eyesRight: ColorExtraSet = sprites.eyeRight.map(e => e && e[0]).map(eyeSprite);
	readonly noses = noses;
	readonly heads = sprites.head1[1];
	readonly extraFaceMarkings = sprites.head1[1];
	readonly frontLegRight = sprites.frontLegs[1];
	readonly backLegRight = sprites.backLegs[1];
	readonly buttMarkState: ButtMarkEditorState = {
		brushType: 'brush',
		brush: 'orange',
	};
	muzzles: ColorExtraSet;
	fangs: ColorExtraSet;
	tags: CharacterTag[] = [
		emptyTag,
	];
	state = new PonyState();
	saved: PonyInfo[] = [];
	activeAnimation = 0;
	loaded = false;
	playAnimation = true;
	deleting = false;
	fixed = false;
	previewExtra = false;
	_previewPony: PonyObject | undefined = undefined;
	sites: SocialSiteInfo[] = [];
	error?: string;
	canSaveFiles = isFileSaverSupported();
	private gameServiceSub?: Subscription;
	private savingLocked = false;
	private interval?: any;
	private syncTimeout?: any;
	private animationTime = 0;
	constructor(
		private gameService: GameService,
		private model: Model,
		private settings: SettingsService,
		private modalService: BsModalService,
		private router: Router
	) {
		this.createMuzzles();
		this.updateMuzzles();
		this.updateHeld();
	}
	private getMuzzleType() {
		return clamp(toInt(this.info && this.info.nose && this.info.nose.type), 0, sprites.noses[0].length);
	}
	createMuzzles() {
		const type = this.getMuzzleType();
		const happy = sprites.noses[0][type][0];

		this.muzzles = sprites.noses
			.slice()
			.map(n => n[type][0])
			.map(({ color, colors, mouth }) => ({
				color, colors, extra: mouth, palettes: [sprites.defaultPalette]
			} as ColorExtra));

		this.fangs = [undefined, {
			color: happy.color, colors: 3, extra: happy.fangs, palettes: [sprites.defaultPalette]
		}];
	}
	updateMuzzles() {
		const type = this.getMuzzleType();
		const happy = sprites.noses[0][type][0];

		this.muzzles!.forEach((m, i) => {
			if (m) {
				const { color, colors, mouth } = sprites.noses[i][type][0];
				m.color = color;
				m.colors = colors;
				m.extra = mouth;
				m.timestamp = Date.now();
			}
		});

		const fangs = this.fangs![1]!;
		fangs.color = happy.color;
		fangs.extra = happy.fangs;
		fangs.timestamp = Date.now();
	}
	updateHeld() {
		if (!this.gameService.playing) {
			updateStateHeld(
				this.state,
				this.settings.browser,
				this.previewPony || this.pony,
				this.gameService.server?.id
			);
		}
	}
	get account() {
		return this.model.__account;
	}
	get loading() {
		return this.model.loading || this.model.updating;
	}
	get updateWarning() {
		return this.gameService.updateWarning;
	}
	get playing() {
		return this.gameService.playing;
	}
	get previewInfo() {
		return this.previewPony ? this.previewPony.__ponyInfo : this.pony.__ponyInfo;
	}
	get previewName() {
		return this.previewPony ? this.previewPony.name : this.pony.name;
	}
	get previewPony() {
		return this._previewPony;
	}
	set previewPony(previewPony: PonyObject | undefined) {
		this._previewPony = previewPony;
		this.updateHeld();
	}
	get charRenderHeld() {
		return this.settings.browser.charRenderHeld === undefined ?
			true :
			this.settings.browser.charRenderHeld;
	}
	set charRenderHeld(value: boolean) {
		this.settings.browser.charRenderHeld = value;
		this.settings.saveBrowserSettings();
		this.updateHeld();
	}
	// get charRenderHealth() {
	// 	return this.settings.browser.charRenderHealth === undefined ?
	// true :
	// this.settings.browser.charRenderHealth;
	// }
	// set charRenderHealth(value: boolean) {
	// 	this.settings.browser.charRenderHealth = value;
	// 	this.settings.saveBrowserSettings();
	// 	this.updateHeld();
	// }
	get previewTag() {
		return getPonyTag(this.previewPony || this.pony, this.account);
	}
	get customOutlines() {
		return this.info.customOutlines;
	}
	get ponies() {
		return this.model.__ponies;
	}
	get pony() {
		return this.model.pony;
	}
	set pony(value: PonyObject) {
		this.model.selectPony(value);
	}
	get info() {
		return this.pony.__ponyInfo!;
	}
	get maneFill() {
		return getBaseFill(this.info.mane);
	}
	get coatFill() {
		return this.info.coatFill;
	}
	get hoovesFill() {
		return getBaseFill(this.info.frontHooves);
	}
	get canExport() {
		return DEVELOPMENT;
	}
	get site() {
		return findById(this.sites, this.pony.site) || this.sites[0];
	}
	set site(value: SocialSiteInfo) {
		this.pony.site = value.id;
	}
	get tag() {
		return findById(this.tags, this.pony.tag) || this.tags[0];
	}
	set tag(value: CharacterTag) {
		this.pony.tag = value.id;
	}
	get lockEyeWhites() {
		return !this.info.unlockEyeWhites;
	}
	set lockEyeWhites(value) {
		this.info.unlockEyeWhites = !value;
	}
	get darken() {
		return !this.info.freeOutlines;
	}
	get matchBackLegsPatterns() {
		return !this.info.matchBackLegsPatterns || this.info.lockLegs;
	}
	set matchBackLegsPatterns(value) {
		this.info.matchBackLegsPatterns = !value;
	}
	get matchFrontLegsPatterns() {
		return !this.info.matchFrontLegsPatterns || this.info.lockLegs;
	}
	set matchFrontLegsPatterns(value) {
		this.info.matchFrontLegsPatterns = !value;
	}
	get lockFrontLegAccessory() {
		return !this.info.unlockFrontLegAccessory;
	}
	set lockFrontLegAccessory(value) {
		this.info.unlockFrontLegAccessory = !value;
	}
	get lockBackLegAccessory() {
		return !this.info.unlockBackLegAccessory;
	}
	set lockBackLegAccessory(value) {
		this.info.unlockBackLegAccessory = !value;
	}
	get lockFrontLegExtraAccessory() {
		return !this.info.unlockFrontLegExtraAccessory;
	}
	set lockFrontLegExtraAccessory(value) {
		this.info.unlockFrontLegExtraAccessory = !value;
	}
	get lockFrontLegArmorAccessory() {
		return !this.info.unlockFrontLegArmorAccessory;
	}
	set lockFrontLegArmorAccessory(value) {
		this.info.unlockFrontLegArmorAccessory = !value;
	}
	get lockSleeves() {
		return !this.info.unlockSleeves;
	}
	set lockSleeves(value) {
		this.info.unlockSleeves = !value;
	}
	get lockBottomFrontLegArmorAccessory() {
		return !this.info.unlockBottomFrontLegArmorAccessory;
	}
	set lockBottomFrontLegArmorAccessory(value) {
		this.info.unlockBottomFrontLegArmorAccessory = !value;
	}
	get lockBackLegArmorAccessory() {
		return !this.info.unlockBackLegArmorAccessory;
	}
	set lockBackLegArmorAccessory(value) {
		this.info.unlockBackLegArmorAccessory = !value;
	}
	get lockBottomBackLegArmorAccessory() {
		return !this.info.unlockBottomBackLegArmorAccessory;
	}
	set lockBottomBackLegArmorAccessory(value) {
		this.info.unlockBottomBackLegArmorAccessory = !value;
	}
	get lockEyelashColor() {
		return !this.info.unlockEyelashColor;
	}
	set lockEyelashColor(value) {
		this.info.unlockEyelashColor = !value;
	}
	}
	get lockFrontHooves() {
		return !this.info.unlockFrontHooves;
	}
	set lockFrontHooves(value) {
		this.info.unlockFrontHooves = !value;
	}
	get lockBackHooves() {
		return !this.info.unlockBackHooves;
	}
	set lockBackHooves(value) {
		this.info.unlockBackHooves = !value;
	}
	get lockWaistAccessories() {
		return !this.info.matchWaistAccessories;
	}
	set lockWaistAccessories(value) {
		this.info.matchWaistAccessories = !value;
	icon(id: string) {
		return getProviderIcon(id);
	}
	hasSleeves(type: number) {
		return SLEEVED_ACCESSORIES.indexOf(type) !== -1;
	}
	hasBackSleeves(type: number) {
		return SLEEVED_BACK_ACCESSORIES.indexOf(type) !== -1;
	}
	hasGun(type: number) {
		return BATTLE_SADDLE.indexOf(type) !== -1;
	}
	hasHideableEars(type: number) {
		return HIDEABLE_EAR_HAT_ACCESSORY.indexOf(type) !== -1;
	}
	ngOnInit() {
		if (this.model.supportWall) {
			this.router.navigate(['/']);
		}
		if (this.model.__account) {
			this.tags.push(...getAvailableTags(this.model.__account));
		}

		this.sites = this.model.sites.filter(s => !!s.name);
		this.updateMuzzles();

		let last = Date.now();

		this.gameServiceSub = this.gameService.onSelected.subscribe(() => this.updateHeld());

		return loadAndInitSpriteSheets().then(() => {
			this.loaded = true;
			this.interval = setInterval(() => {
				const now = Date.now();
				this.update((now - last) / 1000);
				last = now;
			}, 1000 / 24);
		});
	}
	ngOnDestroy() {
		clearInterval(this.interval);
		if (this.gameServiceSub) {
			this.gameServiceSub.unsubscribe();
		}
	}
	changed() {
		if (!this.syncTimeout) {
			this.syncTimeout = requestAnimationFrame(() => {
				this.syncTimeout = undefined;
				syncLockedPonyInfo(this.info);
			});
		}

		if (DEVELOPMENT || BETA) {
			this.state.blushColor = blushColor(parseColorWithAlpha(this.coatFill || '', 1));
		}
	}
	update(delta: number) {
		this.animationTime += delta;

		const animation = this.animations[this.activeAnimation]();
		this.state.animation = animation;

		if (this.playAnimation) {
			this.state.animationFrame =
				Math.floor(this.animationTime * animation.fps) % animation.frames.length;
		}
		this.updateHeld();
	}
	copyCoatColorToTail() {
		if (this.info.tail && this.info.tail.fills) {
			this.info.tail.fills[0] = this.info.coatFill;
			this.changed();
		}
	}
	eyeColorLockChanged(locked: boolean) {
		if (locked) {
			this.info.eyeColorLeft = this.info.eyeColorRight;
		}
	}
	eyeWhiteLockChanged(locked: boolean) {
		if (locked) {
			this.info.eyeWhitesLeft = this.info.eyeWhites;
		}
	}
	eyeOpennessChanged(locked: boolean) {
		if (locked) {
			this.info.eyeOpennessLeft = this.info.eyeOpennessRight;
		}
	}
	eyelashLockChanged(locked: boolean) {
		if (locked) {
			this.info.eyelashColorLeft = this.info.eyelashColor;
		}
	}
	select(pony: PonyObject | undefined) {
		if (pony) {
			this.deleting = false;
			this.pony = pony;
		}
	}
	setActiveAnimation(index: number) {
		this.activeAnimation = index;
		this.animationTime = 0;
	}
	freeOutlinesChanged(_free: boolean) {
		this.changed();
	}
	darkenLockedOutlinesChanged(_darken: boolean) {
		this.changed();
	}
	get canSave() {
		return !this.model.pending && !!this.pony && !!this.pony.name && !this.savingLocked;
	}
	save() {
		if (this.canSave) {
			this.error = undefined;
			this.deleting = false;
			this.savingLocked = true;

			this.model.__savePony(this.pony)
				.catch((e: Error) => this.error = e.message)
				.then(() => delay(2000))
				.then(() => this.savingLocked = false);
		}
	}
	get canRevert() {
		return !!findById(this.ponies, this.pony.id);
	}
	revert() {
		if (this.canRevert) {
			this.select(findById(this.ponies, this.pony.id));
		}
	}
	get canDuplicate() {
		return this.ponies.length < this.model.characterLimit;
	}
	duplicate() {
		if (this.canDuplicate) {
			this.deleting = false;
			this.pony = cloneDeep(this.pony);
			this.pony.name = '';
			this.pony.id = '';
			delete this.pony.states;
		}
	}
	export(index?: number) {
		const frameWidth = 80;
		const frameHeight = 90;
		const animations = index === undefined ?
			this.animations.map(a => a()) :
			[this.animations[index]()];
		const frames = animations.reduce((sum, a) => sum + a.frames.length, 0);
		const info = toPalette(this.info);
		const options = defaultDrawPonyOptions();

		const canvas = drawCanvas(
			frameWidth * frames,
			frameHeight,
			sprites.paletteSpriteSheet,
			TRANSPARENT,
			batch => {
				let i = 0;

				animations.forEach(a => {
					for (let f = 0; f < a.frames.length; f++ , i++) {
						const state = {
							...new PonyState(),
							animation: a,
							animationFrame: f,
							blinkFrame: 1,
						};

						drawPony(
							batch,
							info,
							state,
							i * frameWidth + frameWidth / 2,
							frameHeight - 10, options
						);
					}
				});
			});

		const name = animations.length === 1 ? animations[0].name : 'all';
		saveCanvas(canvas, `${this.pony.name}-${name}.png`);
	}
	async import() {
		if (DEVELOPMENT) {
			const data = await customPrompt(this.modalService, 'Enter data');

			if (data) {
				this.importPony(data);
			}
		}
	}
	private importPony(data: string) {
		if (DEVELOPMENT) {
			this.pony.__ponyInfo = decompressPonyString(data, true);
			const t = decompressPonyString(data, false);
			console.log(JSON.stringify(t, undefined, 2));
		}
	}
	addBlush() {
		if (DEVELOPMENT || BETA) {
			this.state = {
				...this.state,
				expression: createExpression(Eye.Neutral, Eye.Neutral, Muzzle.Smile, Iris.Forward, Iris.Forward, ExpressionExtra.Blush),
			};
			this.changed();
		}
	}
	testSize() {
		function stringifyValues(values: any[]): string {
			return values
				.map(x => JSON.stringify(x)).join(typeof values[0] === 'object' ? ',\n\t' : ', ');
		}

		if (DEVELOPMENT) {
			const compressed = compressPonyString(this.info);
			const regularSize = JSON.stringify(this.info).length;
			const ponyInfoNumber = decompressPony(compressed);
			const precomp = precompressPony(ponyInfoNumber, BLACK, x => x) as any;
			const details = Object.keys(precomp)
				.filter(key => key !== 'version')
				.map(key => ({ key, values: precomp[key] || [] as any[] }))
				.map(({ key, values }) => `${key}: [\n\t${stringifyValues(values)}\n]`)
				.join(',\n');
			const serialized = compressPonyString(this.info);

			console.log(serialized);
			console.log(details);
			console.log(`${serialized.length} / ${regularSize}`);
		}
	}
	testJSON() {
		if (DEVELOPMENT) {
			console.log(JSON.stringify(this.info, undefined, 2));
		}
	}
	exportPony() {
		const data = ponyToExport(this.pony) + '\r\n';
		saveAs(new Blob([data], { type: 'text/plain;charset=utf-8' }), `ashes_${this.pony.name}.at`);
	}
	exportPonies() {
		const data = this.ponies.map(ponyToExport).join('\r\n') + '\r\n';
		saveAs(new Blob([data], { type: 'text/plain;charset=utf-8' }), 'ashes_ponies.at');
	}
	async importPonies(input: HTMLInputElement) {
		const file = input.files ? input.files[0] : undefined;
		const name = file ? file.name.toLowerCase() : '';

		if (file && (name.startsWith('ashes') || name.endsWith('.at'))) {
			const text = await readFileAsText(file);
			const lines = text.split(/\r?\n/g);
			let imported = 0;
			let failed = 0;
			const duplicate = new Set<string>();
			let errorMessage = '';
			for (const line of lines) {
				try {
					const [name, info, desc = ''] = line.split(/\t/g);
					if (duplicate.has(info)) {
						failed++;
						DEVELOPMENT && console.error('Duplicate character');
						continue;
					}
					duplicate.add(info);
					const exist = this.model.__account?.ponies?.some(p => p.info === info);
					if (exist) {
						failed++;
						errorMessage = 'Duplicate character has been found that already exists on your account';
						continue;
					}
					if (name && info) {
						const pony: PonyObject = {
							name,
							id: '',
							info: info,
							desc,
							__ponyInfo: decompressPonyString(info, true),
						};

						await this.model.__savePony(pony, true);
						imported++;
					}
				} catch (e) {
					failed++;
					errorMessage = 'Failed to read the file';
					DEVELOPMENT && console.error(e);
				}
			}
			if (failed) {
				if (imported) {
					customAlert(this.modalService, `✔️ Successfully ${imported} ponies. ✖️ Failed to import ${failed} ponies${errorMessage ? `.\n${errorMessage}` : ''}`);
				} else {
					customAlert(this.modalService, `✖️ Failed to import ponies${errorMessage ? `.\n${errorMessage}` : ''}`);
				}
			} else {
				customAlert(this.modalService, `✔️ Imported ${imported} ponies`);
			}
		} else {
			customAlert(this.modalService, `✖️ File does not contain any ponies`);
		}
		input.value = '';
	}
			createExpression(
				this.info.eyeOpennessRight :
				1,
				this.info.eyeOpennessLeft :
				1,
	get showHideSupporter() {
		if (!this.account)
			return false;
		const sup = this.account.supporter ?? -0xF;
		return sup >= 1;
	}
	get showExport() {
		if (!this.account)
			return false;
		const sup = this.account.supporter ?? -0xF;
		return sup >= 0;
	}

	getLang(index: number) {
		return definedLocalization.get(index);
	}
}

function ponyToExport(pony: PonyObject) {
	return `${pony.name}\t${pony.info}\t${pony.desc || ''}`.trim();
}
