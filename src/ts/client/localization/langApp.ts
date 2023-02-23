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

if (DEVELOPMENT) {
	languages.push({ fullName: 'DEVELOPMENT', short: 'dev' });
}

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
export const lCharMane = definedLocalization.define({
	default: 'manes',
	ru: 'грива',
});
export const lCharHead = definedLocalization.define({
	default: 'head',
	ru: 'голова',
});
export const lCharNeck = definedLocalization.define({
	default: 'neck',
	ru: 'шея',
});
export const lCharBody = definedLocalization.define({
	default: 'body',
	ru: 'тело',
});
export const lCharItems = definedLocalization.define({
	default: 'items',
	ru: 'вещи',
});
export const lCharTail = definedLocalization.define({
	default: 'tail',
	ru: 'хвост',
});
export const lCharFace = definedLocalization.define({
	default: 'face',
	ru: 'лицо',
});
export const lCharLegs = definedLocalization.define({
	default: 'legs',
	ru: 'ноги',
});
export const lCharLegsCapital = definedLocalization.define({
	default: 'Legs',
	ru: 'Ноги',
});

export const lCharChest = definedLocalization.define({
	default: 'chest',
	ru: 'перед',
});
export const lCharBack = definedLocalization.define({
	default: 'back',
	ru: 'зад',
});
export const lCharWaist = definedLocalization.define({
	default: 'waist',
	ru: 'пояс',
});
export const lCharOther = definedLocalization.define({
	default: 'other',
	ru: 'другое',
});
export const lCharEars = definedLocalization.define({
	default: 'Ears',
	ru: 'Уши',
});
export const lCharEarRight = definedLocalization.define({
	default: 'Ear (right)',
	ru: 'Ухо (правое)',
});
export const lCharEarLeft = definedLocalization.define({
	default: 'Ear (left)',
	ru: 'Ухо (левое)',
});
export const lCharCoat = definedLocalization.define({
	default: 'Coat',
	ru: 'Шерсть',
});
export const lCharCoatPattern = definedLocalization.define({
	default: 'Coat pattern',
	ru: 'Шерсть',
});
export const lCharLegsBackRightPattern = definedLocalization.define({
	default: 'Back legs right',
	ru: 'Задняя правая нога',
});
export const lCharLegsBackLeftPattern = definedLocalization.define({
	default: 'Back legs left',
	ru: 'Задние левая нога',
});
export const lCharLegsFrontRightPattern = definedLocalization.define({
	default: 'Front legs right',
	ru: 'Передняя правая нога',
});
export const lCharLegsFrontLeftPattern = definedLocalization.define({
	default: 'Front legs left',
	ru: 'Передняя левая нога',
});
export const lCharLegsBack = definedLocalization.define({
	default: 'Back legs',
	ru: 'Задние ноги',
});
export const lCharLegsFront = definedLocalization.define({
	default: 'Front legs',
	ru: 'Передние ноги',
});
export const charHoovesFront = definedLocalization.define({
	default: 'Front hooves',
	ru: 'Передние копыта',
});
export const lCharHoovesBack = definedLocalization.define({
	default: 'Back hooves',
	ru: 'Задние копыта',
});
export const lCharHorn = definedLocalization.define({
	default: 'Horn',
	ru: 'Рог',
});
export const lCharMagic = definedLocalization.define({
	default: 'Magic',
	ru: 'Магия',
});
export const lCharWings = definedLocalization.define({
	default: 'Wings',
	ru: 'Крылья',
});
export const lCharWingRight = definedLocalization.define({
	default: 'Wing (right)',
	ru: 'Крыло (правое)',
});
export const lCharWingLeft = definedLocalization.define({
	default: 'Wing (left)',
	ru: 'Крыло (левое)',
});
export const lCharMane2 = definedLocalization.define({
	default: 'Mane',
	ru: 'Грива',
});
export const lCharManeBack = definedLocalization.define({
	default: 'Back mane',
	ru: 'Загривок',
});
export const lCharTail2 = definedLocalization.define({
	default: 'Tail',
	ru: 'Хвост',
});
export const lCharEyes = definedLocalization.define({
	default: 'Eyes',
	ru: 'Глаза',
});
export const lCharEyeRight = definedLocalization.define({
	default: 'Eye (right)',
	ru: 'Глаз (правый)',
});
export const lCharEyeLeft = definedLocalization.define({
	default: 'Eye (left)',
	ru: 'Глаз (левый)',
});
export const lCharMuzzle = definedLocalization.define({
	default: 'Muzzle',
	ru: 'Нос',
});
export const lCharFacePattern = definedLocalization.define({
	default: 'Markings',
	ru: 'Лицо',
});
export const lCharFacialHair = definedLocalization.define({
	default: 'Facial hair',
	ru: 'Лицевая растительность',
});
export const lCharMasks = definedLocalization.define({
	default: 'Masks',
	ru: 'Маски',
});
export const lCharFrontLegAccessory = definedLocalization.define({
	default: 'Front leg accessory',
	ru: 'Передние ноги',
});
export const lCharFrontLegAccessoryRight = definedLocalization.define({
	default: 'Front leg accessory (right)',
	ru: 'Передняя нога (правая)',
});
export const lCharFrontLegAccessoryLeft = definedLocalization.define({
	default: 'Front leg accessory (left)',
	ru: 'Передняя нога (левая)',
});
export const lCharBackLegAccessory = definedLocalization.define({
	default: 'Back leg accessory',
	ru: 'Задние ноги',
});
export const lCharBackLegAccessoryRight = definedLocalization.define({
	default: 'Back leg accessory (right)',
	ru: 'Задняя нога (правая)',
});
export const lCharBackLegAccessoryLeft = definedLocalization.define({
	default: 'Back leg accessory (left)',
	ru: 'Задняя нога (левая)',
});
export const lCharFrontLegExtraAccessory = definedLocalization.define({
	default: 'Front leg extra accessory',
	ru: 'Передняя нога доп.',
});
export const lCharFrontLegExtraAccessoryRight = definedLocalization.define({
	default: 'Front leg extra accessory (right)',
	ru: 'Передняя нога доп. (правая)',
});
export const lCharFrontLegExtraAccessoryLeft = definedLocalization.define({
	default: 'Front leg extra accessory (left)',
	ru: 'Передняя нога доп. (левая)',
});
export const lCharFrontHoofRight = definedLocalization.define({
	default: 'Hoof (front, right)',
	ru: 'Копыто (переднее, правое)',
});
export const lCharFrontHoofLeft = definedLocalization.define({
	default: 'Hoof (front, left)',
	ru: 'Копыто (переднее, левое)',
});
export const lCharBackHoofRight = definedLocalization.define({
	default: 'Hoof (back, right)',
	ru: 'Копыто (заднее, правое)',
});
export const lCharBackHoofLeft = definedLocalization.define({
	default: 'Hoof (back, left)',
	ru: 'Копыто (заднее, левое)',
});
export const lCharEyeshadow = definedLocalization.define({
	default: 'Eyeshadow',
	ru: 'Тени',
});
export const lCharLegsPattern = definedLocalization.define({
	default: 'Leg patterns',
	ru: 'Ноги (окрас)',
});
export const lCharEyelashes = definedLocalization.define({
	default: 'Eyelashes',
	ru: 'Ресницы',
});
export const lCharEyeColor = definedLocalization.define({
	default: 'Eye color',
	'en-gb': 'Eye colour',
	ru: 'Цвет глаз',
});
export const lCharEyeColorLeft = definedLocalization.define({
	default: 'Eye color (left)',
	'en-gb': 'Eye colour (left)',
	ru: 'Цвет глаза (левый)',
});
export const lCharEyesclera = definedLocalization.define({
	default: 'Sclera',
	ru: 'Склера',
});
export const lCharEyescleraLeft = definedLocalization.define({
	default: 'Sclera (left)',
	ru: 'Склера (левая)',
});
export const lCharBlushColor = definedLocalization.define({
	default: 'Blush color',
	'en-gb': 'Blush colour',
	ru: 'Цвет румянца',
});
export const lCharEyelashesColor = definedLocalization.define({
	default: 'Eyelashes color',
	'en-gb': 'Eyelashes colour',
	ru: 'Цвет ресниц',
});
export const lCharEyelashesColorRight = definedLocalization.define({
	default: 'Eyelash color (right)',
	'en-gb': 'Eyelash colour (right)',
	ru: 'Цвет ресниц (справа)',
});
export const lCharFangs = definedLocalization.define({
	default: 'Fangs',
	ru: 'Клыки',
});
export const lCharMouth = definedLocalization.define({
	default: 'Mouth',
	ru: 'Рот',
});
export const lCharHeadAccessories = definedLocalization.define({
	default: 'Head accessories',
	ru: 'Головные уборы',
});
export const lCharEarAccessories = definedLocalization.define({
	default: 'Ear accessories',
	ru: 'Серьги',
});
export const lCharFaceAccessories = definedLocalization.define({
	default: 'Face accessories',
	ru: 'Аксессуары для лица',
});
export const lCharFaceAccessoriesAbove = definedLocalization.define({
	default: 'Show face accessory above mask',
	ru: 'Отображать аксессуар для лица поверх маски',
});
export const lCharMaskAccessoriesAbove = definedLocalization.define({
	default: 'Show mask under face accessory',
	ru: 'Отображать маску под аксессуаром для лица',
});
export const lCharToys = definedLocalization.define({
	default: 'Toys',
	ru: 'Игрушки',
});
export const lCharNeckAccessories = definedLocalization.define({
	default: 'Neck accessories',
	ru: 'Аксессуары на шею',
});
export const lCharChestAccessories = definedLocalization.define({
	default: 'Chest accessories',
	ru: 'Аксессуары на тело',
});
export const lCharBackAccessories = definedLocalization.define({
	default: 'Back accessories',
	ru: 'Аксессуары на зад',
});
export const lCharWaistAccessories = definedLocalization.define({
	default: 'Waist accessories',
	ru: 'Аксессуары на пояс',
});
export const lCharBattleSaddles = definedLocalization.define({
	default: 'Battle saddles',
	ru: 'Боевые сёдла',
});
export const lCharWeapons = definedLocalization.define({
	default: 'Weapons',
	ru: 'Оружие',
});
export const lCharBodyExtras = definedLocalization.define({
	default: 'Extras',
	ru: 'Дополнительно',
});
export const lCharLegFrontArmorTop = definedLocalization.define({
	default: 'Both front top',
	ru: 'Обе передние сверху',
});
export const lCharLegFrontArmorTopLeft = definedLocalization.define({
	default: 'Front top left',
	ru: 'Передняя верхняя слева',
});
export const lCharLegFrontArmorTopRight = definedLocalization.define({
	default: 'Front top right',
	ru: 'Передняя верхняя справа',
});
export const lCharLegFrontArmorBottom = definedLocalization.define({
	default: 'Both front bottom',
	ru: 'Обе передних снизу',
});
export const lCharLegFrontArmorBottomLeft = definedLocalization.define({
	default: 'Front bottom left',
	ru: 'Передняя нижняя слева',
});
export const lCharLegFrontArmorBottomRight = definedLocalization.define({
	default: 'Front bottom right',
	ru: 'Передняя нижняя справа',
});
export const lCharLegBackArmorTop = definedLocalization.define({
	default: 'Both back top',
	ru: 'Обе задние сверху',
});
export const lCharLegBackArmorTopLeft = definedLocalization.define({
	default: 'Back top left',
	ru: 'Задняя верхняя слева',
});
export const lCharLegBackArmorTopRight = definedLocalization.define({
	default: 'Back top right',
	ru: 'Задняя верхняя справа',
});
export const lCharLegBackArmorBottom = definedLocalization.define({
	default: 'Both back bottom',
	ru: 'Обе задние снизу',
});
export const lCharLegBackArmorBottomLeft = definedLocalization.define({
	default: 'Back bottom left',
	ru: 'Задняя нижняя слева',
});
export const lCharLegBackArmorBottomRight = definedLocalization.define({
	default: 'Back bottom right',
	ru: 'Задняя нижняя справа',
});
export const lCharFrontAndBackLegs = definedLocalization.define({
	default: 'for front and back legs',
	ru: 'на передние и задние',
});
export const lCharBothFrontLegs = definedLocalization.define({
	default: 'for both front legs',
	ru: 'обе передние ноги',
});
export const lCharBothBackLegs = definedLocalization.define({
	default: 'for both back legs',
	ru: 'обе задние ноги',
});
export const lCharBothFrontLegsExtra = definedLocalization.define({
	default: 'for both front legs extra',
	ru: 'обе передние ноги доп.',
});
export const lCharShowPreview = definedLocalization.define({
	default: 'show preview',
	ru: 'предпросмотр',
});
export const lCharShowPreview2 = definedLocalization.define({
	default: '(you have to enable these accessories in-game)',
	ru: '(эти игрушки нужно надевать в самой игре)',
});
export const lCharSleeves = definedLocalization.define({
	default: 'Sleeves',
	ru: 'Рукава',
});
export const lCharPantSleeves = definedLocalization.define({
	default: 'Sleeves',
	ru: 'Штанины',
});
export const lCharBothFrontLegsTop = definedLocalization.define({
	default: 'for both front legs top',
	ru: 'обе передние ноги, верх',
});
export const lCharBothFrontLegsBottom = definedLocalization.define({
	default: 'for both front legs bottom ',
	ru: 'обе передние ноги, низ',
});
export const lCharBothBackLegsTop = definedLocalization.define({
	default: 'for both back legs top',
	ru: 'обе задние ноги, верх',
});
export const lCharBothBackLegsBottom = definedLocalization.define({
	default: 'for both back legs bottom',
	ru: 'обе задние ноги, низ',
});
export const lCharMatchFrontHooves = definedLocalization.define({
	default: 'Match front hooves',
	ru: 'Одинаковые передние копыта',
});
export const lCharMatchBackHooves = definedLocalization.define({
	default: 'Match back hooves',
	ru: 'Одинаковые задние копыта',
});
export const lCharMatchEars = definedLocalization.define({
	default: 'Match ears',
	ru: 'Одинаковые уши',
});
export const lCharMatchWings = definedLocalization.define({
	default: 'Match wings',
	ru: 'Одинаковые крылья',
});
export const lCharMatchLegPatterns = definedLocalization.define({
	default: 'Match leg patterns',
	ru: 'Одинаковые окрасы ног',
});
export const lCharMatchFrontLegPatterns = definedLocalization.define({
	default: 'Match front legs patterns',
	ru: 'Одинак. окрасы передних ног',
});
export const lCharMatchBackLegPatterns = definedLocalization.define({
	default: 'Match back legs patterns',
	ru: 'Одинак. окрасы задних ног',
});
export const lCharMatchedSleeves = definedLocalization.define({
	default: 'Both sleeves',
	ru: 'Одинаковые рукава',
});
export const lCharSleeveLeft = definedLocalization.define({
	default: 'Left sleeve',
	ru: 'Левый рукав',
});
export const lCharSleeveRight = definedLocalization.define({
	default: 'Right sleeve',
	ru: 'Правый рукав',
});

export const lCharSameSleeves = definedLocalization.define({
	default: 'Use the same sleeves',
	ru: 'Исп. одинаковые рукава',
});
export const lCharNoFly = definedLocalization.define({
	default: 'This wing combination doesn\'t allow you to fly',
	ru: 'Эта комбинация крыльев не позволит вам летать',
});

export const lCharSameAccessory = definedLocalization.define({
	default: 'Use the same accessory',
	ru: 'Исп. одинаковые аксессуары',
});
export const lCharColorPattern = definedLocalization.define({
	default: 'Color pattern',
	'en-gb': 'Colour pattern',
	ru: 'Окрас',
});
export const lCharColor = definedLocalization.define({
	default: 'Color',
	'en-gb': 'Colour',
	ru: 'Цвет',
});
export const lCharImportPony = definedLocalization.define({
	default: 'Import pony',
	ru: 'Загрузить персонажа',
});
export const lCharImportOptions = definedLocalization.define({
	default: 'Import options',
	ru: 'Импорт',
});
export const lCharShowSocial = definedLocalization.define({
	default: 'Show social site',
	ru: 'Отображать соц. сеть',
});
export const lCharAdvanced = definedLocalization.define({
	default: 'Advanced options',
	ru: 'Расширенные настройки',
});
export const lCharRespawn = definedLocalization.define({
	default: 'always respawn inside Stable',
	ru: 'всегда появляться в Стойле',
});
export const lCharOutlines = definedLocalization.define({
	default: 'allow custom outlines',
	ru: 'изменяемые контуры',
});
export const lCharDarkenOutlines = definedLocalization.define({
	default: 'don\'t darken outlines',
	ru: 'не затемнять контуры',
});
export const lCharDontDarkenOutlines = definedLocalization.define({
	default: 'darken locked outlines',
	ru: 'затемнять закрытые контуры',
});
export const lCharShowSocialDesc = definedLocalization.define({
	default: 'Shows social site next to your name to prove to others that it\'s your account',
	ru: 'Отображает выбранную соц. сеть под именем персонажа чтобы доказать другим что это вы',
});
export const lCharDesc = definedLocalization.define({
	default: 'Description',
	ru: 'Описание',
});
export const lCharAnim = definedLocalization.define({
	default: 'Animation',
	ru: 'Анимация',
});
export const lCharSuppOptions = definedLocalization.define({
	default: 'Supporter options',
	ru: 'Саппортерские настр.',
});
export const lCharSuppHide = definedLocalization.define({
	default: 'hide supporter tag',
	ru: 'скрыть тэг саппортера',
});
export const lCharSuppExportOptions = definedLocalization.define({
	default: 'Export options',
	ru: 'Экспорт',
});
export const lCharSuppExportPony = definedLocalization.define({
	default: 'Export pony',
	ru: 'Выгрузить персонажа',
});
export const lCharDescHelp1 = definedLocalization.define({
	default: 'Description and tags help you organize and search for your ponies.',
	ru: 'Описание и тэги помогут вам правильно организовать своих персонажей.',
});
export const lCharDescHelp2 = definedLocalization.define({
	default: 'Use # tags to be able to quickly find specific ponies like #oc #armor or #winter',
	ru: 'Используйте символ # чтобы найти нужную группу персонажей, например #броня или #зима',
});
export const lCharDescHelp3 = definedLocalization.define({
	default: 'Use @ tags to sort your ponies. @top to put them at the start of the list, @end at the end,',
	ru: 'Используйте символ @ чтобы сортировать своих персонажей. @top поставит их в начало списка, @end — в конец, ',
});
export const lCharDescHelp4 = definedLocalization.define({
	default: 'and @1 @2 @3 ... to order them manually.',
	ru: 'а @1 @2 @3 и т.д. поможет создать точный порядок.',
});
export const lCharTagsExample = definedLocalization.define({
	default: 'example: has a gun #armor #winter',
	ru: 'пример: есть оружие #броня #зима',
});

export const lCharButtmark = definedLocalization.define({
	default: 'Butt mark',
	ru: 'Метка',
});
export const lCharButtmarkNoflip = definedLocalization.define({
	default: 'don\'t flip mark on the right side',
	ru: 'не отзеркаливать метку на правом боку',
});
export const lCharPNG = definedLocalization.define({
	default: 'Save as PNG',
	ru: 'Сохранить как PNG',
});
export const lCharDuplicate = definedLocalization.define({
	default: 'Duplicate',
	ru: 'Клонировать',
});
export const lCharRevert = definedLocalization.define({
	default: 'Revert',
	ru: 'Сбросить',
});
export const lCharSave = definedLocalization.define({
	default: 'Save',
	ru: 'Сохранить',
});
export const lSaveAndPlay = definedLocalization.define({
	default: 'Save & Play',
	ru: 'Сохранить и Играть',
});

export const lAccSettings = definedLocalization.define({
	default: 'Account settings',
	ru: 'Настройки аккаунта',
});
export const lAccDetails = definedLocalization.define({
	default: 'Account details',
	ru: 'Информация об аккаунте',
});
export const lAccID = definedLocalization.define({
	default: 'Account ID',
	ru: 'ID аккаунта',
});
export const lAccName = definedLocalization.define({
	default: 'Account name',
	ru: 'Имя аккаунта',
});
export const lAccNameHelp = definedLocalization.define({
	default: 'This name will be visible to other players',
	ru: 'Это имя будет видно другим игрокам',
});
export const lAccBirthday = definedLocalization.define({
	default: 'Date of birth',
	ru: 'Дата рождения',
});
export const lAccSocial = definedLocalization.define({
	default: 'Connected social accounts',
	ru: 'Подключённые аккаунты соц. сетей',
});
export const lAccSocialHelp = definedLocalization.define({
	default: 'If you remove social account, you won\'t be able to use it to sign-in to the game anymore.',
	ru: 'Если вы удалите аккаунт соц. сети, то вы более не сможете зайти через него в игру.',
});
export const lAccSocial1 = definedLocalization.define({
	default: 'Please do NOT connect any social sites that do not belong to you!',
	ru: 'НИКОГДА не подключайте аккаунты соц. сетей которые вам не принадлежат!',
});
export const lAccSocial2 = definedLocalization.define({
	default: 'Connecting social sites belonging to other people may result in unexpected account merge',
	ru: 'Подключение чужих аккаунтов соц. сетей может повлечь собой слияние обоих аккаунтов',
});
export const lAccSocial3 = definedLocalization.define({
	default: 'and loss of one or both accounts.',
	ru: ' и потерю одного или обоих из них.',
});
export const lAccSocial4 = definedLocalization.define({
	default: 'Please contact us if you accidentally merge your account with someone else.',
	ru: 'Свяжитесь с нами если вы случайно соединили свой аккаунт с чужим.',
});
export const lAccConnectSocial = definedLocalization.define({
	default: 'connect another social site to this account',
	ru: 'подключить ещё соц. сетей к этому аккаунту',
});
export const lAccConnectSuccess = definedLocalization.define({
	default: 'Account connected successfully',
	ru: 'Аккаунт был привязан успешно',
});
export const lAccRemoveSuccess = definedLocalization.define({
	default: 'Account removed successfully',
	ru: 'Аккаунт был отвязан успешно',
});
export const lAccPage = definedLocalization.define({
	default: 'Page',
	ru: 'Страница',
});
export const lAccPrevPage = definedLocalization.define({
	default: 'Previous page',
	ru: 'Назад',
});
export const lAccNextPage = definedLocalization.define({
	default: 'Next page',
	ru: 'Вперёд',
});
export const lAccHiddenPlayers = definedLocalization.define({
	default: 'Hidden players',
	ru: 'Скрытые игроки',
});
export const lAccUnhidePlayer = definedLocalization.define({
	default: 'unhide player',
	ru: 'Раскрыть игрока',
});
export const lAccNoHidden = definedLocalization.define({
	default: 'no hidden players',
	ru: 'вы никого не скрывали',
});

export const lAccSave = definedLocalization.define({
	default: 'Save',
	ru: 'Сохранить',
});
export const lAccSaved = definedLocalization.define({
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
export const lAccLoading = definedLocalization.define({
	default: 'loading...',
	ru: 'загрузка...',
});
export const lSupChatColor1a = definedLocalization.define({
	default: 'Use ',
	ru: 'Используйте команду',
});
export const lSupChatColor1b = definedLocalization.define({
	default: ' command to use supporter chat color.',
	ru: 'чтобы писать текстом саппортера.',
});

export const lSupChatColor2a = definedLocalization.define({
	default: 'Use ',
	ru: 'Используйте команды ',
});
export const lSupChatColor2b = definedLocalization.define({
	default: ' and ',
	ru: ' и ',
});
export const lSupChatColor2c = definedLocalization.define({
	default: 'commands to use lower tier supporter chat colors.',
	ru: 'чтобы писать текстом саппортера уровней ниже.',
});

export const supRewardTier = definedLocalization.define({
	default: 'Your reward tier:',
	ru: 'Ваш уровень награды:',
});
export const lSupRewardList = definedLocalization.define({
	default: 'Your rewards include:',
	ru: 'Ваш список включает в себя:',
});
export const lSupThank = definedLocalization.define({
	default: 'Thank you for your support!',
	ru: 'Благодарим за Вашу поддержку!',
});


export const lCharFrontHooves = definedLocalization.define({
	default: 'Front hooves',
	ru: 'Передние копыта',
});


export const lCharBackHooves = definedLocalization.define({
	default: 'Back hooves',
	ru: 'Задние копыта',
});


export const lPreviewOptions = definedLocalization.define({
	default: 'Preview options',
	ru: 'Настройки предпросмотра',
});

export const lRenderHold = definedLocalization.define({
	default: 'Render held item',
	ru: 'Показывать удерживаемый предмет',
});

export const lSecondShort = definedLocalization.define({
	default: 's',
	ru: 'сек'
});
//character-select
export const lCharNew = definedLocalization.define({
	default: 'new',
	ru: 'создать'
});
export const lCharEdit = definedLocalization.define({
	default: 'edit',
	ru: 'изменить'
});
export const lCharName = definedLocalization.define({
	default: 'Name of your character',
	ru: 'Введите имя персонажа'
});

export const lActivate = definedLocalization.define({
	default: 'Activate',
	ru: 'Активировать',
});

export const lJoinOnDiscord = definedLocalization.define({
	default: 'Join us on Discord!',
	//ru: '',
});

export const lDiscordMain = definedLocalization.define({
	default: 'Ashes Town main Discord',
	//ru: '',
});

export const lDiscordMainRu = definedLocalization.define({
	default: 'Ashes Town Russian Discord!',
	//ru: '',
});
