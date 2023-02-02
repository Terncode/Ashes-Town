import { definedLocalization } from '../gameUtils';
export interface Lang {
	fullName: string;
	short: string | null;
}

export const languages: Lang[] = [
	{ fullName: 'Auto', short: null },
	{ fullName: 'English', short: 'en' },
	{ fullName: 'Русский', short: 'ru' },
];

// Localization for file
// .src\ts\components\app\app.pug

export const lHome = definedLocalization.define({
	default: 'Home',
	ru: 'Главная'
});
export const lHelp = definedLocalization.define({
	default: 'Help',
	ru: 'Помощь'
});
export const lAbout = definedLocalization.define({
	default: 'About',
	ru: 'Инфо'
});
export const lContributors = definedLocalization.define({
	default: 'Contributors',
	ru: 'Контрибьютеры'
});
export const lCharacters = definedLocalization.define({
	default: 'Characters',
	ru: 'Персонажи'
});
export const lVersion = definedLocalization.define({
	default: 'Version',
	ru: 'Версия'
});
export const lPrivacyPolicy = definedLocalization.define({
	default: 'Privacy policy',
	ru: 'Политика конфиденциальности'
});
export const lTermsOfService = definedLocalization.define({
	default: 'Terms of service',
	ru: 'Условия использования'
});
export const charMane = definedLocalization.define({
	default: 'manes',
	ru: 'грива',
});
export const charHead = definedLocalization.define({
	default: 'head',
	ru: 'голова',
});
export const charNeck = definedLocalization.define({
	default: 'neck',
	ru: 'шея',
});
export const charBody = definedLocalization.define({
	default: 'body',
	ru: 'тело',
});
export const charItems = definedLocalization.define({
	default: 'items',
	ru: 'вещи',
});
export const charTail = definedLocalization.define({
	default: 'tail',
	ru: 'хвост',
});
export const charFace = definedLocalization.define({
	default: 'face',
	ru: 'лицо',
});
export const charLegs = definedLocalization.define({
	default: 'legs',
	ru: 'ноги',
});
export const charLegsCapital = definedLocalization.define({
	default: 'Legs',
	ru: 'Ноги',
});

export const charChest = definedLocalization.define({
	default: 'chest',
	ru: 'перед',
});
export const charBack = definedLocalization.define({
	default: 'back',
	ru: 'зад',
});
export const charWaist = definedLocalization.define({
	default: 'waist',
	ru: 'пояс',
});
export const charOther = definedLocalization.define({
	default: 'other',
	ru: 'другое',
});
export const charEars = definedLocalization.define({
	default: 'Ears',
	ru: 'Уши',
});
export const charEarRight = definedLocalization.define({
	default: 'Ear (right)',
	ru: 'Ухо (правое)',
});
export const charEarLeft = definedLocalization.define({
	default: 'Ear (left)',
	ru: 'Ухо (левое)',
});
export const charCoat = definedLocalization.define({
	default: 'Coat',
	ru: 'Шерсть',
});
export const charCoatPattern = definedLocalization.define({
	default: 'Coat pattern',
	ru: 'Шерсть',
});
export const charLegsBackRightPattern = definedLocalization.define({
	default: 'Back legs right',
	ru: 'Задняя правая нога',
});
export const charLegsBackLeftPattern = definedLocalization.define({
	default: 'Back legs left',
	ru: 'Задние левая нога',
});
export const charLegsFrontRightPattern = definedLocalization.define({
	default: 'Front legs right',
	ru: 'Передняя правая нога',
});
export const charLegsFrontLeftPattern = definedLocalization.define({
	default: 'Front legs left',
	ru: 'Передняя левая нога',
});
export const charLegsBack = definedLocalization.define({
	default: 'Back legs',
	ru: 'Задние ноги',
});
export const charLegsFront = definedLocalization.define({
	default: 'Front legs',
	ru: 'Передние ноги',
});
export const charHoovesFront = definedLocalization.define({
	default: 'Front hooves',
	ru: 'Передние копыта',
});
export const charHoovesBack = definedLocalization.define({
	default: 'Back hooves',
	ru: 'Задние копыта',
});
export const charHorn = definedLocalization.define({
	default: 'Horn',
	ru: 'Рог',
});
export const charMagic = definedLocalization.define({
	default: 'Magic',
	ru: 'Магия',
});
export const charWings = definedLocalization.define({
	default: 'Wings',
	ru: 'Крылья',
});
export const charWingRight = definedLocalization.define({
	default: 'Wing (right)',
	ru: 'Крыло (правое)',
});
export const charWingLeft = definedLocalization.define({
	default: 'Wing (left)',
	ru: 'Крыло (левое)',
});
export const charMane2 = definedLocalization.define({
	default: 'Mane',
	ru: 'Грива',
});
export const charManeBack = definedLocalization.define({
	default: 'Back mane',
	ru: 'Загривок',
});
export const charTail2 = definedLocalization.define({
	default: 'Tail',
	ru: 'Хвост',
});
export const charEyes = definedLocalization.define({
	default: 'Eyes',
	ru: 'Глаза',
});
export const charEyeRight = definedLocalization.define({
	default: 'Eye (right)',
	ru: 'Глаз (правый)',
});
export const charEyeLeft = definedLocalization.define({
	default: 'Eye (left)',
	ru: 'Глаз (левый)',
});
export const charMuzzle = definedLocalization.define({
	default: 'Muzzle',
	ru: 'Нос',
});
export const charFacePattern = definedLocalization.define({
	default: 'Markings',
	ru: 'Лицо',
});

export const charFacialHair = definedLocalization.define({
	default: 'Facial hair',
	ru: 'Лицевая растительность',
});
export const charMasks = definedLocalization.define({
	default: 'Masks',
	ru: 'Маски',
});
export const charFrontLegAccessory = definedLocalization.define({
	default: 'Front leg accessory',
	ru: 'Передние ноги',
});
export const charFrontLegAccessoryRight = definedLocalization.define({
	default: 'Front leg accessory (right)',
	ru: 'Передняя нога (правая)',
});
export const charFrontLegAccessoryLeft = definedLocalization.define({
	default: 'Front leg accessory (left)',
	ru: 'Передняя нога (левая)',
});
export const charBackLegAccessory = definedLocalization.define({
	default: 'Back leg accessory',
	ru: 'Задние ноги',
});
export const charBackLegAccessoryRight = definedLocalization.define({
	default: 'Back leg accessory (right)',
	ru: 'Задняя нога (правая)',
});
export const charBackLegAccessoryLeft = definedLocalization.define({
	default: 'Back leg accessory (left)',
	ru: 'Задняя нога (левая)',
});
export const charFrontLegExtraAccessory = definedLocalization.define({
	default: 'Front leg extra accessory',
	ru: 'Передняя нога доп.',
});
export const charFrontLegExtraAccessoryRight = definedLocalization.define({
	default: 'Front leg extra accessory (right)',
	ru: 'Передняя нога доп. (правая)',
});
export const charFrontLegExtraAccessoryLeft = definedLocalization.define({
	default: 'Front leg extra accessory (left)',
	ru: 'Передняя нога доп. (левая)',
});
export const charEyeshadow = definedLocalization.define({
	default: 'Eyeshadow',
	ru: 'Тени',
});
export const charLegsPattern = definedLocalization.define({
	default: 'Leg patterns',
	ru: 'Ноги (окрас)',
});
export const charEyelashes = definedLocalization.define({
	default: 'Eyelashes',
	ru: 'Ресницы',
});
export const charEyeColor = definedLocalization.define({
	default: 'Eye color',
	'en-gb': 'Eye colour',
	ru: 'Цвет глаз',
});
export const charEyeColorLeft = definedLocalization.define({
	default: 'Eye color (left)',
	'en-gb': 'Eye colour (left)',
	ru: 'Цвет глаза (левый)',
});
export const charEyeSclera = definedLocalization.define({
	default: 'Sclera',
	ru: 'Склера',
});
export const charEyeScleraLeft = definedLocalization.define({
	default: 'Sclera (left)',
	ru: 'Склера (левая)',
});
export const charBlushColor = definedLocalization.define({
	default: 'Blush color',
	'en-gb': 'Blush colour',
	ru: 'Цвет румянца',
});
export const charEyelashesColor = definedLocalization.define({
	default: 'Eyelashes color',
	'en-gb': 'Eyelashes colour',
	ru: 'Цвет ресниц',
});
export const charEyelashesColorRight = definedLocalization.define({
	default: 'Eyelash color (right)',
	'en-gb': 'Eyelash colour (right)',
	ru: 'Цвет ресниц (справа)',
});
export const charFangs = definedLocalization.define({
	default: 'Fangs',
	ru: 'Клыки',
});
export const charMouth = definedLocalization.define({
	default: 'Mouth',
	ru: 'Рот',
});
export const charHeadAccessories = definedLocalization.define({
	default: 'Head accessories',
	ru: 'Головные уборы',
});
export const charEarAccessories = definedLocalization.define({
	default: 'Ear accessories',
	ru: 'Серьги',
});
export const charFaceAccessories = definedLocalization.define({
	default: 'Face accessories',
	ru: 'Аксессуары для лица',
});
export const charFaceAccessoriesAbove = definedLocalization.define({
	default: 'Show face accessory above mask',
	ru: 'Отображать аксессуар для лица поверх маски',
});
export const charMaskAccessoriesAbove = definedLocalization.define({
	default: 'Show mask under face accessory',
	ru: 'Отображать маску под аксессуаром для лица',
});
export const charToys = definedLocalization.define({
	default: 'Toys',
	ru: 'Игрушки',
});
export const charNeckAccessories = definedLocalization.define({
	default: 'Neck accessories',
	ru: 'Аксессуары на шею',
});
export const charChestAccessories = definedLocalization.define({
	default: 'Chest accessories',
	ru: 'Аксессуары на тело',
});
export const charBackAccessories = definedLocalization.define({
	default: 'Back accessories',
	ru: 'Аксессуары на зад',
});
export const charWaistAccessories = definedLocalization.define({
	default: 'Waist accessories',
	ru: 'Аксессуары на пояс',
});
export const charBattleSaddles = definedLocalization.define({
	default: 'Battle saddles',
	ru: 'Боевые сёдла',
});
export const charWeapons = definedLocalization.define({
	default: 'Weapons',
	ru: 'Оружие',
});
export const charBodyExtras = definedLocalization.define({
	default: 'Extras',
	ru: 'Дополнительно',
});
export const charLegFrontArmorTop = definedLocalization.define({
	default: 'Both front top',
	ru: 'Обе передние сверху',
});
export const charLegFrontArmorTopLeft = definedLocalization.define({
	default: 'Front top left',
	ru: 'Передняя верхняя слева',
});
export const charLegFrontArmorTopRight = definedLocalization.define({
	default: 'Front top right',
	ru: 'Передняя верхняя справа',
});
export const charLegFrontArmorBottom = definedLocalization.define({
	default: 'Both front bottom',
	ru: 'Обе передних снизу',
});
export const charLegFrontArmorBottomLeft = definedLocalization.define({
	default: 'Front bottom left',
	ru: 'Передняя нижняя слева',
});
export const charLegFrontArmorBottomRight = definedLocalization.define({
	default: 'Front bottom right',
	ru: 'Передняя нижняя справа',
});
export const charLegBackArmorTop = definedLocalization.define({
	default: 'Both back top',
	ru: 'Обе задние сверху',
});
export const charLegBackArmorTopLeft = definedLocalization.define({
	default: 'Back top left',
	ru: 'Задняя верхняя слева',
});
export const charLegBackArmorTopRight = definedLocalization.define({
	default: 'Back top right',
	ru: 'Задняя верхняя справа',
});
export const charLegBackArmorBottom = definedLocalization.define({
	default: 'Both back bottom',
	ru: 'Обе задние снизу',
});
export const charLegBackArmorBottomLeft = definedLocalization.define({
	default: 'Back bottom left',
	ru: 'Задняя нижняя слева',
});
export const charLegBackArmorBottomRight = definedLocalization.define({
	default: 'Back bottom right',
	ru: 'Задняя нижняя справа',
});
export const charFrontAndBackLegs = definedLocalization.define({
	default: 'for front and back legs',
	ru: 'на передние и задние',
});
export const charBothFrontLegs = definedLocalization.define({
	default: 'for both front legs',
	ru: 'обе передние ноги',
});
export const charBothBackLegs = definedLocalization.define({
	default: 'for both back legs',
	ru: 'обе задние ноги',
});
export const charBothFrontLegsExtra = definedLocalization.define({
	default: 'for both front legs extra',
	ru: 'обе передние ноги доп.',
});
export const charShowPreview = definedLocalization.define({
	default: 'show preview',
	ru: 'предпросмотр',
});
export const charShowPreview2 = definedLocalization.define({
	default: '(you have to enable these accessories in-game)',
	ru: '(эти игрушки нужно надевать в самой игре)',
});
export const charSleeves = definedLocalization.define({
	default: 'Sleeves',
	ru: 'Рукава',
});
export const charBothFrontLegsTop = definedLocalization.define({
	default: 'for both front legs top',
	ru: 'обе передние ноги, верх',
});
export const charBothFrontLegsBottom = definedLocalization.define({
	default: 'for both front legs bottom ',
	ru: 'обе передние ноги, низ',
});
export const charBothBackLegsTop = definedLocalization.define({
	default: 'for both back legs top',
	ru: 'обе задние ноги, верх',
});
export const charBothBackLegsBottom = definedLocalization.define({
	default: 'for both back legs bottom',
	ru: 'обе задние ноги, низ',
});
export const charMatchEars = definedLocalization.define({
	default: 'Match ears',
	ru: 'Одинаковые уши',
});
export const charMatchWings = definedLocalization.define({
	default: 'Match wings',
	ru: 'Одинаковые крылья',
});
export const charMatchLegPatterns = definedLocalization.define({
	default: 'Match leg patterns',
	ru: 'Одинаковые окрасы ног',
});
export const charMatchFrontLegPatterns = definedLocalization.define({
	default: 'Match front legs patterns',
	ru: 'Одинак. окрасы передних ног',
});
export const charMatchBackLegPatterns = definedLocalization.define({
	default: 'Match back legs patterns',
	ru: 'Одинак. окрасы задних ног',
});
export const charMatchedSleeves = definedLocalization.define({
	default: 'Both sleeves',
	ru: 'Одинаковые рукава',
});
export const charSleeveLeft = definedLocalization.define({
	default: 'Left sleeve',
	ru: 'Левый рукав',
});
export const charSleeveRight = definedLocalization.define({
	default: 'Right sleeve',
	ru: 'Правый рукав',
});

export const charSameSleeves = definedLocalization.define({
	default: 'Use the same sleeves',
	ru: 'Исп. одинаковые рукава',
});
export const charExtraPattern = definedLocalization.define({
	default: 'Extra pattern',
	ru: 'Дополнительный окрас',
});
export const charNoFly = definedLocalization.define({
	default: 'This wing combination doesn\'t allow you to fly',
	ru: 'Эта комбинация крыльев не позволит вам летать',
});

export const charSameAccessory = definedLocalization.define({
	default: 'Use the same accessory',
	ru: 'Исп. одинаковые аксессуары',
});
export const charColorPattern = definedLocalization.define({
	default: 'Color pattern',
	'en-gb': 'Colour pattern',
	ru: 'Окрас',
});
export const charColor = definedLocalization.define({
	default: 'Color',
	'en-gb': 'Colour',
	ru: 'Цвет',
});
export const charImportPony = definedLocalization.define({
	default: 'Import pony',
	ru: 'Загрузить персонажа',
});
export const charImportOptions = definedLocalization.define({
	default: 'Import options',
	ru: 'Импорт',
});
export const charShowSocial = definedLocalization.define({
	default: 'Show social site',
	ru: 'Отображать соц. сеть',
});
export const charAdvanced = definedLocalization.define({
	default: 'Advanced options',
	ru: 'Расширенные настройки',
});
export const charRespawn = definedLocalization.define({
	default: 'always respawn inside Stable',
	ru: 'всегда появляться в Стойле',
});
export const charOutlines = definedLocalization.define({
	default: 'allow custom outlines',
	ru: 'изменяемые контуры',
});
export const charDarkenOutlines = definedLocalization.define({
	default: 'don\'t darken outlines',
	ru: 'не затемнять контуры',
});
export const charDontDarkenOutlines = definedLocalization.define({
	default: 'darken locked outlines',
	ru: 'затемнять закрытые контуры',
});
export const charShowSocialDesc = definedLocalization.define({
	default: 'Shows social site next to your name to prove to others that it\'s your account',
	ru: 'Отображает выбранную соц. сеть под именем персонажа чтобы доказать другим что это вы',
});
export const charDesc = definedLocalization.define({
	default: 'Description',
	ru: 'Описание',
});
export const charAnim = definedLocalization.define({
	default: 'Animation',
	ru: 'Анимация',
});
export const charSuppOptions = definedLocalization.define({
	default: 'Supporter options',
	ru: 'Саппортерские настр.',
});
export const charSuppHide = definedLocalization.define({
	default: 'hide supporter tag',
	ru: 'скрыть тэг саппортера',
});
export const charSuppExportOptions = definedLocalization.define({
	default: 'Export options',
	ru: 'Экспорт',
});
export const charSuppExportPony = definedLocalization.define({
	default: 'Export pony',
	ru: 'Выгрузить персонажа',
});
export const charDescHelp1 = definedLocalization.define({
	default: 'Description and tags help you organize and search for your ponies.',
	ru: 'Описание и тэги помогут вам правильно организовать своих персонажей.',
});
export const charDescHelp2 = definedLocalization.define({
	default: 'Use # tags to be able to quickly find specific ponies like #oc #armor or #winter',
	ru: 'Используйте символ # чтобы найти нужную группу персонажей, например #броня или #зима',
});
export const charDescHelp3 = definedLocalization.define({
	default: 'Use @ tags to sort your ponies. @top to put them at the start of the list, @end at the end,',
	ru: 'Используйте символ @ чтобы сортировать своих персонажей. @top поставит их в начало списка, @end — в конец, ',
});
export const charDescHelp4 = definedLocalization.define({
	default: 'and @1 @2 @3 ... to order them manually.',
	ru: 'а @1 @2 @3 и т.д. поможет создать точный порядок.',
});
export const charTagsExample = definedLocalization.define({
	default: 'example: has a gun #armor #winter',
	ru: 'пример: есть оружие #броня #зима',
});

export const charButtmark = definedLocalization.define({
	default: 'Butt mark',
	ru: 'Метка',
});
export const charButtmarkNoflip = definedLocalization.define({
	default: 'don\'t flip mark on the right side',
	ru: 'не отзеркаливать метку на правом боку',
});
export const charPNG = definedLocalization.define({
	default: 'Save as PNG',
	ru: 'Сохранить как PNG',
});
export const charDuplicate = definedLocalization.define({
	default: 'Duplicate',
	ru: 'Клонировать',
});
export const charRevert = definedLocalization.define({
	default: 'Revert',
	ru: 'Сбросить',
});
export const charSave = definedLocalization.define({
	default: 'Save',
	ru: 'Сохранить',
});

export const accSettings = definedLocalization.define({
	default: 'Account settings',
	ru: 'Настройки аккаунта',
});
export const accDetails = definedLocalization.define({
	default: 'Account details',
	ru: 'Информация об аккаунте',
});
export const accID = definedLocalization.define({
	default: 'Account ID',
	ru: 'ID аккаунта',
});
export const accName = definedLocalization.define({
	default: 'Account name',
	ru: 'Имя аккаунта',
});
export const accNameHelp = definedLocalization.define({
	default: 'This name will be visible to other players',
	ru: 'Это имя будет видно другим игрокам',
});
export const accBirthday = definedLocalization.define({
	default: 'Date of birth',
	ru: 'Дата рождения',
});
export const accSocial = definedLocalization.define({
	default: 'Connected social accounts',
	ru: 'Подключённые аккаунты соц. сетей',
});
export const accSocialHelp = definedLocalization.define({
	default: 'If you remove social account, you won\'t be able to use it to sign-in to the game anymore.',
	ru: 'Если вы удалите аккаунт соц. сети, то вы более не сможете зайти через него в игру.',
});
export const accSocial1 = definedLocalization.define({
	default: 'Please do NOT connect any social sites that do not belong to you!',
	ru: 'НИКОГДА не подключайте аккаунты соц. сетей которые вам не принадлежат!',
});
export const accSocial2 = definedLocalization.define({
	default: 'Connecting social sites belonging to other people may result in unexpected account merge',
	ru: 'Подключение чужих аккаунтов соц. сетей может повлечь собой слияние обоих аккаунтов',
});
export const accSocial3 = definedLocalization.define({
	default: 'and loss of one or both accounts.',
	ru: ' и потерю одного или обоих из них.',
});
export const accSocial4 = definedLocalization.define({
	default: 'Please contact us if you accidentally merge your account with someone else.',
	ru: 'Свяжитесь с нами если вы случайно соединили свой аккаунт с чужим.',
});
export const accConnectSocial = definedLocalization.define({
	default: 'connect another social site to this account',
	ru: 'подключить ещё соц. сетей к этому аккаунту',
});
export const accConnectSuccess = definedLocalization.define({
	default: 'Account connected successfully',
	ru: 'Аккаунт был привязан успешно',
});
export const accRemoveSuccess = definedLocalization.define({
	default: 'Account removed successfully',
	ru: 'Аккаунт был отвязан успешно',
});
export const accPage = definedLocalization.define({
	default: 'Page',
	ru: 'Страница',
});
export const accPrevPage = definedLocalization.define({
	default: 'Previous page',
	ru: 'Назад',
});
export const accNextPage = definedLocalization.define({
	default: 'Next page',
	ru: 'Вперёд',
});
export const accHiddenPlayers = definedLocalization.define({
	default: 'Hidden players',
	ru: 'Скрытые игроки',
});
export const accUnhidePlayer = definedLocalization.define({
	default: 'unhide player',
	ru: 'Раскрыть игрока',
});
export const accNoHidden = definedLocalization.define({
	default: 'no hidden players',
	ru: 'вы никого не скрывали',
});

export const accSave = definedLocalization.define({
	default: 'Save',
	ru: 'Сохранить',
});
export const accSaved = definedLocalization.define({
	default: 'Changes saved',
	ru: 'Изменения сохранены',
});
export const lTermsOfServiceUrl = definedLocalization.define({
	default: '/termsofservice.html',
	ru: '/termsofserviceRU.html',
});
export const lPrivacyPolicyUrl = definedLocalization.define({
	default: 'privacypolicy.html',
	ru: 'privacypolicyRU.html',
});
export const accLoading = definedLocalization.define({
	default: 'loading...',
	ru: 'загрузка...',
});
export const supSupChatColor1a = definedLocalization.define({
	default: 'Use ',
	ru: 'Используйте команду',
});
export const supSupChatColor1b = definedLocalization.define({
	default: ' command to use supporter chat color.',
	ru: 'чтобы писать текстом саппортера.',
});

export const supSupChatColor2a = definedLocalization.define({
	default: 'Use ',
	ru: 'Используйте команды ',
});
export const supSupChatColor2b = definedLocalization.define({
	default: ' and ',
	ru: ' и ',
});
export const supSupChatColor2c = definedLocalization.define({
	default: 'commands to use lower tier supporter chat colors.',
	ru: 'чтобы писать текстом саппортера уровней ниже.',
});

export const supRewardTier = definedLocalization.define({
	default: 'Your reward tier:',
	ru: 'Ваш уровень награды:',
});
export const supRewardList = definedLocalization.define({
	default: 'Your rewards include:',
	ru: 'Ваш список включает в себя:',
});
export const supThank = definedLocalization.define({
	default: 'Thank you for your support!',
	ru: 'Благодарим за Вашу поддержку!',
});
