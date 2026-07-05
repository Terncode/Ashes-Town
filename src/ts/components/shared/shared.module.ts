import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
// import { ScrollingModule } from '@angular/cdk/scrolling';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { TooltipModule } from 'ngx-bootstrap/tooltip';
import { PopoverModule } from 'ngx-bootstrap/popover';
import { ButtonsModule } from 'ngx-bootstrap/buttons';
import { ModalModule } from 'ngx-bootstrap/modal';

import { ActionBar } from './action-bar/action-bar';
import { ActionButton } from './action-button/action-button';
import { ActionsModal } from './actions-modal/actions-modal';
import { BitmapBox } from './bitmap-box/bitmap-box';
import { ButtMarkEditor } from './butt-mark-editor/butt-mark-editor';
import { MenuItem } from './menu-item/menu-item';
import { MenuBar } from './menu-bar/menu-bar';
import { CharacterList } from './character-list/character-list';
import { CharacterPreview } from './character-preview/character-preview';
import { CharacterSelect } from './character-select/character-select';
import { EmoteBox } from './emote-box/emote-box';
import { SliderBar } from './slider-bar/slider-bar';
import { SpriteBox } from './sprite-box/sprite-box';
import { EntityBox } from './entity-box/entity-box';
import { SpriteSelection } from './sprite-selection/sprite-selection';
import { SupportButton } from './support-button/support-button';
import { SupporterPony } from './supporter-pony/supporter-pony';
import { DiscordButton } from './discord-button/discord-button';
import { DiscordPony } from './discord-pony/discord-pony';
import { SetSelection, SetOutlineHidden } from './set-selection/set-selection';
import { CheckBox } from './check-box/check-box';
import { PortraitBox } from './portrait-box/portrait-box';
import { ScalePicker } from './scale-picker/scale-picker';
import { ColorPicker } from './color-picker/color-picker';
import { CustomCheckbox } from './custom-checkbox/custom-checkbox';
import { DatePicker } from './date-picker/date-picker';
import { SignInBox } from './sign-in-box/sign-in-box';
import { PonyBox } from './pony-box/pony-box';
import { ModBox } from './mod-box/mod-box';
import { PartyBox } from './party-box/party-box';
import { PartyList } from './party-list/party-list';
import { SiteInfo } from './site-info/site-info';
import { SettingsBox } from './settings-box/settings-box';
import { SettingsModal } from './settings-modal/settings-modal';
import { InvitesModal } from './invites-modal/invites-modal';
import { FillOutline } from './fill-outline/fill-outline';
import { FriendsBox } from './friends-box/friends-box';
import { InstallButton } from './install-button/install-button';
import { KbdKey } from './kbd-key/kbd-key';
import { PlayBox } from './play-box/play-box';
import { ChatBox } from './chat-box/chat-box';
import { ChatLog } from './chat-log/chat-log';
import { Inventory } from './inventory/inventory';
import { AllBars } from './all-bars/all-bars';
import { SwapBox } from './swap-box/swap-box';
import { SiteLinks } from './site-links/site-links';
import { NotificationItem } from './notification/notification-item';
import { NotificationList } from './notification/notification-list';
import { tabsetComponents } from './tabset/tabset';
import { PlayNotice } from './play-notice/play-notice';
import { PageLoader } from './page-loader/page-loader';
import { virtualListDirectives, VirtualList } from './virtual-list/virtual-list';

import { Anchor } from './directives/anchor';
import { BtnHighlight, BtnHighlightDanger } from './directives/btnHighlight';
import { draggableComponents } from './directives/draggable';
import { AgDrag } from './directives/agDrag';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { AgAutoFocus } from './directives/agAutoFocus';
import { LinkCurrent } from './directives/linkCurrent';
import { LabelledBy } from './directives/labelledBy';
import { RevSrc } from './directives/revSrc';
import { FixToTop } from './directives/fixToTop';
import { FocusTitle } from './directives/focusTitle';
import { FocusTrap } from './directives/focusTrap';
import { HasFeature } from './directives/hasFeature';
import { dropdownDirectives } from './directives/dropdown';
import { SaveActiveTab } from './directives/saveActiveTab';

import { SiteNamePipe } from './pipes/siteName';
import { VisitPTButton } from './visit-pt-button/visit-pt-button';
import { VisitPTPony } from './visit-pt-pony/visit-pt-pony';
import { TradeModal } from './trade-modal/trade-modal';
import { InteractionManager } from './interaction-manager/interaction-manager';
import { ChangelogModal } from './changelog-modal/changelog-modal';
import { TOSModal } from './tos-modal/tos-modal';
import { ChangelogPopupButton } from './changelog-popup/changelog-popup-button';
import { MoneyText } from './money-text/money-text';
import { HealthBar } from './health-bar/health-bar';
import { WeaponActivator } from './weapon-activator/weapon-activator';
import { PlayerHud } from './player-hud/player-hud';
import { TmNgOdometerModule } from 'odometer-ngx';
import { PickableModal } from './pickable-modal/pickable-modal';
import { WarpModal } from './warp-modal/warp-modal';
import { InventoryItem } from './inventory-item/inventory-item';
import { InventoryItemSlot } from './inventory-item-slot/inventory-item-slot';
import { InventoryItemTooltip } from './inventory-item-tooltip/inventory-item-tooltip';
import { DeathScreen } from './death-screen/death-screen';
import { Debugger } from '../app/debugger/debugger';
import { PlayerTradeModal } from './player-trade-modal/player-trade-modal';
import { MoneyButtons } from './money-buttons/money-buttons';
import { KeybindingModal } from './keybinding-modal/keybinding-modal';
import { KbdKeyMapped } from './kbd-key-mapped/kbd-key-mapped';
import { KbdKeyMappedMultiple } from './kbd-key-mapped-multiple/kbd-key-mapped-multiple';
import { KbdKeyAuto } from './kbd-key-auto/kbd-key-auto';
import { Spoiler } from './spoiler/spoiler';
import { AlertModalComponent } from '../../client/popups/alert';
import { ConfirmModalComponent } from '../../client/popups/confirm';
import { PromptModalComponent } from '../../client/popups/prompt';
import { SmartNumberInput } from './smart-number-input/smart-number-input';
import { SupportLogos } from './support-logos/support-logos';
import { GameMap } from './game-map/game-map';
import { GameMapModal } from './game-map-modal/game-map-modal';
import { SoundEffectDirective } from './directives/UISound';
import { ArticleButton } from './article-button/article-button';

const declarations = [
	ActionBar,
	ActionButton,
	ActionsModal,
	BitmapBox,
	ButtMarkEditor,
	MenuBar,
	MenuItem,
	CharacterList,
	CharacterPreview,
	CharacterSelect,
	EmoteBox,
	SliderBar,
	SpriteBox,
	EntityBox,
	SpriteSelection,
	SupportButton,
	SupportLogos,
	SupporterPony,
	DiscordButton,
	ArticleButton,
	DiscordPony,
	VisitPTButton,
	VisitPTPony,
	SetSelection,
	SetOutlineHidden,
	CheckBox,
	PortraitBox,
	ScalePicker,
	SwapBox,
	ColorPicker,
	CustomCheckbox,
	DatePicker,
	SignInBox,
	InteractionManager,
	TradeModal,
	PickableModal,
	WarpModal,
	PlayerTradeModal,
	MoneyButtons,
	PonyBox,
	ModBox,
	PartyBox,
	PartyList,
	SiteInfo,
	SettingsBox,
	SettingsModal,
	KbdKeyAuto,
	KbdKeyMapped,
	KbdKeyMappedMultiple,
	KeybindingModal,
	FillOutline,
	FriendsBox,
	InstallButton,
	InvitesModal,
	TOSModal,
	ChangelogModal,
	ChangelogPopupButton,
	KbdKey,
	PlayBox,
	PlayNotice,
	PageLoader,
	ChatBox,
	ChatLog,
	Inventory,
	InventoryItem,
	InventoryItemSlot,
	InventoryItemTooltip,
	DeathScreen,
	SiteLinks,
	AllBars,
	NotificationItem,
	NotificationList,
	...dropdownDirectives,
	...tabsetComponents,
	...draggableComponents,
	...virtualListDirectives,
	VirtualList,
	Anchor,
	BtnHighlight,
	BtnHighlightDanger,
	AgDrag,
	AgAutoFocus,
	LinkCurrent,
	LabelledBy,
	RevSrc,
	FixToTop,
	FocusTitle,
	FocusTrap,
	HasFeature,
	SaveActiveTab,
	SiteNamePipe,
	MoneyText,
	WeaponActivator,
	HealthBar,
	PlayerHud,
	GameMap,
	GameMapModal,
	Debugger,
	Spoiler,
	SmartNumberInput,
	AlertModalComponent,
	PromptModalComponent,
	ConfirmModalComponent,
	SoundEffectDirective,
];

@NgModule({
	imports: [
		BrowserModule,
		RouterModule,
		FormsModule,
		TooltipModule.forRoot(),
		PopoverModule,
		ButtonsModule,
		ModalModule.forRoot(),
		FontAwesomeModule,
		DragDropModule,
		TmNgOdometerModule,
		// ScrollingModule,
	],
	declarations: declarations,
	exports: [declarations, DragDropModule],
	entryComponents: [
		AlertModalComponent,
		PromptModalComponent,
		ConfirmModalComponent,
	]
})
export class SharedModule {
}
