import { DefinedLocalization } from '../../common/localization';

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

export const lHome = DefinedLocalization.define({
	default: 'Home',
	ru: 'Главная'
});
export const lHelp = DefinedLocalization.define({
	default: 'Help',
	ru: 'Помощь'
});
export const lAbout = DefinedLocalization.define({
	default: 'About',
	ru: 'Инфо'
});
export const lContributors = DefinedLocalization.define({
	default: 'Contributors',
	ru: 'Контрибьютеры'
});
export const lCharacters = DefinedLocalization.define({
	default: 'Characters',
	ru: 'Персонажи'
});
export const lVersion = DefinedLocalization.define({
	default: 'Version',
	ru: 'Версия'
});
export const lPrivacyPolicy = DefinedLocalization.define({
	default: 'Privacy policy',
	ru: 'Политика конфиденциальности'
});
export const lTermsOfService = DefinedLocalization.define({
	default: 'Terms of service',
	ru: 'Условия использования'
});
export const lChangelog = DefinedLocalization.define({
	default: 'Changelog',
	ru: 'Список изменений'
});
export const lBanAppeals = DefinedLocalization.define({
	default: 'Ban appeals',
	ru: 'Обжалование бана'
});
export const lVisitPT = DefinedLocalization.define({
	default: 'Visit Pony Town main server!',
	ru: 'Посетите Pony Town!'
});
export const lCharMane = DefinedLocalization.define({
	default: 'manes',
	ru: 'грива',
});
export const lCharHead = DefinedLocalization.define({
	default: 'head',
	ru: 'голова',
});
export const lCharNeck = DefinedLocalization.define({
	default: 'neck',
	ru: 'шея',
});
export const lCharBody = DefinedLocalization.define({
	default: 'body',
	ru: 'тело',
});
export const lCharItems = DefinedLocalization.define({
	default: 'items',
	ru: 'вещи',
});
export const lCharTail = DefinedLocalization.define({
	default: 'tail',
	ru: 'хвост',
});
export const lCharFace = DefinedLocalization.define({
	default: 'face',
	ru: 'лицо',
});
export const lCharLegs = DefinedLocalization.define({
	default: 'legs',
	ru: 'ноги',
});
export const lCharLegsCapital = DefinedLocalization.define({
	default: 'Legs',
	ru: 'Ноги',
});

export const lCharChest = DefinedLocalization.define({
	default: 'chest',
	ru: 'перед',
});
export const lCharBack = DefinedLocalization.define({
	default: 'back',
	ru: 'зад',
});
export const lCharWaist = DefinedLocalization.define({
	default: 'waist',
	ru: 'пояс',
});
export const lCharOther = DefinedLocalization.define({
	default: 'other',
	ru: 'другое',
});
export const lCharEars = DefinedLocalization.define({
	default: 'Ears',
	ru: 'Уши',
});
export const lCharEarRight = DefinedLocalization.define({
	default: 'Ear (right)',
	ru: 'Ухо (правое)',
});
export const lCharEarLeft = DefinedLocalization.define({
	default: 'Ear (left)',
	ru: 'Ухо (левое)',
});
export const lCharCoat = DefinedLocalization.define({
	default: 'Coat',
	ru: 'Шерсть',
});
export const lCharCoatPattern = DefinedLocalization.define({
	default: 'Coat pattern',
	ru: 'Шерсть',
});
export const lCharLegsBackRightPattern = DefinedLocalization.define({
	default: 'Back legs right',
	ru: 'Задняя правая нога',
});
export const lCharLegsBackLeftPattern = DefinedLocalization.define({
	default: 'Back legs left',
	ru: 'Задние левая нога',
});
export const lCharLegsFrontRightPattern = DefinedLocalization.define({
	default: 'Front legs right',
	ru: 'Передняя правая нога',
});
export const lCharLegsFrontLeftPattern = DefinedLocalization.define({
	default: 'Front legs left',
	ru: 'Передняя левая нога',
});
export const lCharLegsBack = DefinedLocalization.define({
	default: 'Back legs',
	ru: 'Задние ноги',
});
export const lCharLegsFront = DefinedLocalization.define({
	default: 'Front legs',
	ru: 'Передние ноги',
});
export const charHoovesFront = DefinedLocalization.define({
	default: 'Front hooves',
	ru: 'Передние копыта',
});
export const lCharHoovesBack = DefinedLocalization.define({
	default: 'Back hooves',
	ru: 'Задние копыта',
});
export const lCharHorn = DefinedLocalization.define({
	default: 'Horn',
	ru: 'Рог',
});
export const lCharMagic = DefinedLocalization.define({
	default: 'Magic',
	ru: 'Магия',
});
export const lCharWings = DefinedLocalization.define({
	default: 'Wings',
	ru: 'Крылья',
});
export const lCharWingRight = DefinedLocalization.define({
	default: 'Wing (right)',
	ru: 'Крыло (правое)',
});
export const lCharWingLeft = DefinedLocalization.define({
	default: 'Wing (left)',
	ru: 'Крыло (левое)',
});
export const lCharMane2 = DefinedLocalization.define({
	default: 'Mane',
	ru: 'Грива',
});
export const lCharManeBack = DefinedLocalization.define({
	default: 'Back mane',
	ru: 'Загривок',
});
export const lCharTail2 = DefinedLocalization.define({
	default: 'Tail',
	ru: 'Хвост',
});
export const lCharEyes = DefinedLocalization.define({
	default: 'Eyes',
	ru: 'Глаза',
});
export const lCharEyeRight = DefinedLocalization.define({
	default: 'Eye (right)',
	ru: 'Глаз (правый)',
});
export const lCharEyeLeft = DefinedLocalization.define({
	default: 'Eye (left)',
	ru: 'Глаз (левый)',
});
export const lCharMuzzle = DefinedLocalization.define({
	default: 'Muzzle',
	ru: 'Нос',
});
export const lCharFacePattern = DefinedLocalization.define({
	default: 'Markings',
	ru: 'Лицо',
});
export const lCharFacialHair = DefinedLocalization.define({
	default: 'Facial hair',
	ru: 'Лицевая растительность',
});
export const lCharMasks = DefinedLocalization.define({
	default: 'Masks',
	ru: 'Маски',
});
export const lCharFrontLegAccessory = DefinedLocalization.define({
	default: 'Front leg accessory',
	ru: 'Передние ноги',
});
export const lCharFrontLegAccessoryRight = DefinedLocalization.define({
	default: 'Front leg accessory (right)',
	ru: 'Передняя нога (правая)',
});
export const lCharFrontLegAccessoryLeft = DefinedLocalization.define({
	default: 'Front leg accessory (left)',
	ru: 'Передняя нога (левая)',
});
export const lCharBackLegAccessory = DefinedLocalization.define({
	default: 'Back leg accessory',
	ru: 'Задние ноги',
});
export const lCharBackLegAccessoryRight = DefinedLocalization.define({
	default: 'Back leg accessory (right)',
	ru: 'Задняя нога (правая)',
});
export const lCharBackLegAccessoryLeft = DefinedLocalization.define({
	default: 'Back leg accessory (left)',
	ru: 'Задняя нога (левая)',
});
export const lCharFrontLegExtraAccessory = DefinedLocalization.define({
	default: 'Front leg extra accessory',
	ru: 'Передняя нога доп.',
});
export const lCharFrontLegExtraAccessoryRight = DefinedLocalization.define({
	default: 'Front leg extra accessory (right)',
	ru: 'Передняя нога доп. (правая)',
});
export const lCharFrontLegExtraAccessoryLeft = DefinedLocalization.define({
	default: 'Front leg extra accessory (left)',
	ru: 'Передняя нога доп. (левая)',
});
export const lCharFrontHoofRight = DefinedLocalization.define({
	default: 'Hoof (front, right)',
	ru: 'Копыто (переднее, правое)',
});
export const lCharFrontHoofLeft = DefinedLocalization.define({
	default: 'Hoof (front, left)',
	ru: 'Копыто (переднее, левое)',
});
export const lCharBackHoofRight = DefinedLocalization.define({
	default: 'Hoof (back, right)',
	ru: 'Копыто (заднее, правое)',
});
export const lCharBackHoofLeft = DefinedLocalization.define({
	default: 'Hoof (back, left)',
	ru: 'Копыто (заднее, левое)',
});
export const lCharEyeshadow = DefinedLocalization.define({
	default: 'Eyeshadow',
	ru: 'Тени',
});
export const lCharLegsPattern = DefinedLocalization.define({
	default: 'Leg patterns',
	ru: 'Ноги (окрас)',
});
export const lCharEyelashes = DefinedLocalization.define({
	default: 'Eyelashes',
	ru: 'Ресницы',
});
export const lCharEyeColor = DefinedLocalization.define({
	default: 'Eye color',
	'en-gb': 'Eye colour',
	ru: 'Цвет глаз',
});
export const lCharEyeColorLeft = DefinedLocalization.define({
	default: 'Eye color (left)',
	'en-gb': 'Eye colour (left)',
	ru: 'Цвет глаза (левый)',
});
export const lCharEyesclera = DefinedLocalization.define({
	default: 'Sclera',
	ru: 'Склера',
});
export const lCharEyescleraLeft = DefinedLocalization.define({
	default: 'Sclera (left)',
	ru: 'Склера (левая)',
});
export const lCharBlushColor = DefinedLocalization.define({
	default: 'Blush color',
	'en-gb': 'Blush colour',
	ru: 'Цвет румянца',
});
export const lCharEyelashesColor = DefinedLocalization.define({
	default: 'Eyelashes color',
	'en-gb': 'Eyelashes colour',
	ru: 'Цвет ресниц',
});
export const lCharEyelashesColorRight = DefinedLocalization.define({
	default: 'Eyelash color (right)',
	'en-gb': 'Eyelash colour (right)',
	ru: 'Цвет ресниц (справа)',
});
export const lCharFangs = DefinedLocalization.define({
	default: 'Fangs',
	ru: 'Клыки',
});
export const lCharMouth = DefinedLocalization.define({
	default: 'Mouth',
	ru: 'Рот',
});
export const lCharHeadAccessories = DefinedLocalization.define({
	default: 'Head accessories',
	ru: 'Головные уборы',
});
export const lCharEarAccessories = DefinedLocalization.define({
	default: 'Ear accessories',
	ru: 'Серьги',
});
export const lCharFaceAccessories = DefinedLocalization.define({
	default: 'Face accessories',
	ru: 'Аксессуары для лица',
});
export const lCharFaceAccessoriesAbove = DefinedLocalization.define({
	default: 'Show face accessory above mask',
	ru: 'Отображать аксессуар для лица поверх маски',
});
export const lCharMaskAccessoriesAbove = DefinedLocalization.define({
	default: 'Show mask under face accessory',
	ru: 'Отображать маску под аксессуаром для лица',
});
export const lCharShowEars = DefinedLocalization.define({
	default: 'Show ears',
	ru: 'Отображать уши',
});
export const lCharToys = DefinedLocalization.define({
	default: 'Toys',
	ru: 'Игрушки',
});
export const lCharNeckAccessories = DefinedLocalization.define({
	default: 'Neck accessories',
	ru: 'Аксессуары на шею',
});
export const lCharChestAccessories = DefinedLocalization.define({
	default: 'Chest accessories',
	ru: 'Аксессуары на тело',
});
export const lCharBackAccessories = DefinedLocalization.define({
	default: 'Back accessories',
	ru: 'Аксессуары на зад',
});
export const lCharWaistAccessories = DefinedLocalization.define({
	default: 'Waist accessories',
	ru: 'Аксессуары на пояс',
});
export const lCharBattleSaddles = DefinedLocalization.define({
	default: 'Battle saddles',
	ru: 'Боевые сёдла',
});
export const lCharWeapons = DefinedLocalization.define({
	default: 'Weapons',
	ru: 'Оружие',
});
export const lCharBodyExtras = DefinedLocalization.define({
	default: 'Extras',
	ru: 'Дополнительно',
});
export const lCharLegFrontArmorTop = DefinedLocalization.define({
	default: 'Both front top',
	ru: 'Обе передние сверху',
});
export const lCharLegFrontArmorTopLeft = DefinedLocalization.define({
	default: 'Front top left',
	ru: 'Передняя верхняя слева',
});
export const lCharLegFrontArmorTopRight = DefinedLocalization.define({
	default: 'Front top right',
	ru: 'Передняя верхняя справа',
});
export const lCharLegFrontArmorBottom = DefinedLocalization.define({
	default: 'Both front bottom',
	ru: 'Обе передних снизу',
});
export const lCharLegFrontArmorBottomLeft = DefinedLocalization.define({
	default: 'Front bottom left',
	ru: 'Передняя нижняя слева',
});
export const lCharLegFrontArmorBottomRight = DefinedLocalization.define({
	default: 'Front bottom right',
	ru: 'Передняя нижняя справа',
});
export const lCharLegBackArmorTop = DefinedLocalization.define({
	default: 'Both back top',
	ru: 'Обе задние сверху',
});
export const lCharLegBackArmorTopLeft = DefinedLocalization.define({
	default: 'Back top left',
	ru: 'Задняя верхняя слева',
});
export const lCharLegBackArmorTopRight = DefinedLocalization.define({
	default: 'Back top right',
	ru: 'Задняя верхняя справа',
});
export const lCharLegBackArmorBottom = DefinedLocalization.define({
	default: 'Both back bottom',
	ru: 'Обе задние снизу',
});
export const lCharLegBackArmorBottomLeft = DefinedLocalization.define({
	default: 'Back bottom left',
	ru: 'Задняя нижняя слева',
});
export const lCharLegBackArmorBottomRight = DefinedLocalization.define({
	default: 'Back bottom right',
	ru: 'Задняя нижняя справа',
});
export const lCharFrontAndBackLegs = DefinedLocalization.define({
	default: 'for front and back legs',
	ru: 'на передние и задние',
});
export const lCharBothFrontLegs = DefinedLocalization.define({
	default: 'for both front legs',
	ru: 'обе передние ноги',
});
export const lCharBothBackLegs = DefinedLocalization.define({
	default: 'for both back legs',
	ru: 'обе задние ноги',
});
export const lCharBothFrontLegsExtra = DefinedLocalization.define({
	default: 'for both front legs extra',
	ru: 'обе передние ноги доп.',
});
export const lCharShowPreview = DefinedLocalization.define({
	default: 'show preview',
	ru: 'предпросмотр',
});
export const lCharShowPreview2 = DefinedLocalization.define({
	default: '(you have to enable these accessories in-game)',
	ru: '(эти игрушки нужно надевать в самой игре)',
});
export const lCharSleeves = DefinedLocalization.define({
	default: 'Sleeves',
	ru: 'Рукава',
});
export const lCharPantSleeves = DefinedLocalization.define({
	default: 'Sleeves',
	ru: 'Штанины',
});
export const lCharBothFrontLegsTop = DefinedLocalization.define({
	default: 'for both front legs top',
	ru: 'обе передние ноги, верх',
});
export const lCharBothFrontLegsBottom = DefinedLocalization.define({
	default: 'for both front legs bottom ',
	ru: 'обе передние ноги, низ',
});
export const lCharBothBackLegsTop = DefinedLocalization.define({
	default: 'for both back legs top',
	ru: 'обе задние ноги, верх',
});
export const lCharBothBackLegsBottom = DefinedLocalization.define({
	default: 'for both back legs bottom',
	ru: 'обе задние ноги, низ',
});
export const lCharMatchFrontHooves = DefinedLocalization.define({
	default: 'Match front hooves',
	ru: 'Одинаковые передние копыта',
});
export const lCharMatchBackHooves = DefinedLocalization.define({
	default: 'Match back hooves',
	ru: 'Одинаковые задние копыта',
});
export const lCharMatchEars = DefinedLocalization.define({
	default: 'Match ears',
	ru: 'Одинаковые уши',
});
export const lCharMatchWings = DefinedLocalization.define({
	default: 'Match wings',
	ru: 'Одинаковые крылья',
});
export const lCharMatchLegPatterns = DefinedLocalization.define({
	default: 'Match leg patterns',
	ru: 'Одинаковые окрасы ног',
});
export const lCharMatchFrontLegPatterns = DefinedLocalization.define({
	default: 'Match front legs patterns',
	ru: 'Одинак. окрасы передних ног',
});
export const lCharMatchBackLegPatterns = DefinedLocalization.define({
	default: 'Match back legs patterns',
	ru: 'Одинак. окрасы задних ног',
});
export const lCharMatchedSleeves = DefinedLocalization.define({
	default: 'Both sleeves',
	ru: 'Одинаковые рукава',
});
export const lCharSleeveLeft = DefinedLocalization.define({
	default: 'Left sleeve',
	ru: 'Левый рукав',
});
export const lCharSleeveRight = DefinedLocalization.define({
	default: 'Right sleeve',
	ru: 'Правый рукав',
});

export const lCharSameSleeves = DefinedLocalization.define({
	default: 'Use the same sleeves',
	ru: 'Исп. одинаковые рукава',
});

export const lCharExtraPattern = DefinedLocalization.define({
	default: 'Extra pattern',
	ru: 'Дополнительный окрас',
});

export const lCharNoFly = DefinedLocalization.define({
	default: 'This wing combination doesn\'t allow you to fly',
	ru: 'Эта комбинация крыльев не позволит вам летать',
});

export const lCharSameAccessory = DefinedLocalization.define({
	default: 'Use the same accessory',
	ru: 'Исп. одинаковые аксессуары',
});
export const lCharMatchWaistAccessories = DefinedLocalization.define({
	default: 'Match waist accessories',
	ru: 'Одинаковые аксессуары на пояс',
});
export const lCharWaistAccessoryLeft = DefinedLocalization.define({
	default: 'Waist (left)',
	ru: 'Пояс (слева)',
});
export const lCharWaistAccessoryRight = DefinedLocalization.define({
	default: 'Waist (right)',
	ru: 'Пояс (справа)',
});
export const lCharColorPattern = DefinedLocalization.define({
	default: 'Color pattern',
	'en-gb': 'Colour pattern',
	ru: 'Окрас',
});
export const lCharColor = DefinedLocalization.define({
	default: 'Color',
	'en-gb': 'Colour',
	ru: 'Цвет',
});
export const lCharImportPony = DefinedLocalization.define({
	default: 'Import pony',
	ru: 'Загрузить персонажа',
});
export const lCharImportOptions = DefinedLocalization.define({
	default: 'Import options',
	ru: 'Импорт',
});
export const lCharShowSocial = DefinedLocalization.define({
	default: 'Show social site',
	ru: 'Отображать соц. сеть',
});
export const lCharAdvanced = DefinedLocalization.define({
	default: 'Advanced options',
	ru: 'Расширенные настройки',
});
export const lCharRespawn = DefinedLocalization.define({
	default: 'reset last position',
	ru: 'сбрасывать последнюю позицию',
});
export const lCharOutlines = DefinedLocalization.define({
	default: 'allow custom outlines',
	ru: 'изменяемые контуры',
});
export const lCharDarkenOutlines = DefinedLocalization.define({
	default: 'don\'t darken outlines',
	ru: 'не затемнять контуры',
});
export const lCharDontDarkenOutlines = DefinedLocalization.define({
	default: 'darken locked outlines',
	ru: 'затемнять закрытые контуры',
});
export const lCharShowSocialDesc = DefinedLocalization.define({
	default: 'Shows social site next to your name to prove to others that it\'s your account',
	ru: 'Отображает выбранную соц. сеть под именем персонажа чтобы доказать другим что это вы',
});
export const lCharDesc = DefinedLocalization.define({
	default: 'Description',
	ru: 'Описание',
});
export const lCharAnim = DefinedLocalization.define({
	default: 'Animation',
	ru: 'Анимация',
});
export const lCharSuppOptions = DefinedLocalization.define({
	default: 'Supporter options',
	ru: 'Саппортерские настр.',
});
export const lCharSuppHide = DefinedLocalization.define({
	default: 'hide supporter tag',
	ru: 'скрыть тэг саппортера',
});
export const lCharSuppExportOptions = DefinedLocalization.define({
	default: 'Export options',
	ru: 'Экспорт',
});
export const lCharSuppExportPony = DefinedLocalization.define({
	default: 'Export pony',
	ru: 'Выгрузить персонажа',
});
export const lCharDescHelp1 = DefinedLocalization.define({
	default: 'Description and tags help you organize and search for your ponies.',
	ru: 'Описание и тэги помогут вам правильно организовать своих персонажей.',
});
export const lCharDescHelp2 = DefinedLocalization.define({
	default: 'Use # tags to be able to quickly find specific ponies like #oc #armor or #winter',
	ru: 'Используйте символ # чтобы найти нужную группу персонажей, например #броня или #зима',
});
export const lCharDescHelp3 = DefinedLocalization.define({
	default: 'Use @ tags to sort your ponies. @top to put them at the start of the list, @end at the end,',
	ru: 'Используйте символ @ чтобы сортировать своих персонажей. @top поставит их в начало списка, @end — в конец, ',
});
export const lCharDescHelp4 = DefinedLocalization.define({
	default: 'and @1 @2 @3 ... to order them manually.',
	ru: 'а @1 @2 @3 и т.д. поможет создать точный порядок.',
});
export const lCharTagsExample = DefinedLocalization.define({
	default: 'example: has a gun #armor #winter',
	ru: 'пример: есть оружие #броня #зима',
});

export const lCharButtmark = DefinedLocalization.define({
	default: 'Butt mark',
	ru: 'Метка',
});
export const lCharButtmarkNoflip = DefinedLocalization.define({
	default: 'don\'t flip mark on the right side',
	ru: 'не отзеркаливать метку на правом боку',
});
export const lCharPNG = DefinedLocalization.define({
	default: 'Save as PNG',
	ru: 'Сохранить как PNG',
});
export const lCharDuplicate = DefinedLocalization.define({
	default: 'Duplicate',
	ru: 'Клонировать',
});
export const lCharRevert = DefinedLocalization.define({
	default: 'Revert',
	ru: 'Сбросить',
});
export const lCharSave = DefinedLocalization.define({
	default: 'Save',
	ru: 'Сохранить',
});
export const lSaveAndPlay = DefinedLocalization.define({
	default: 'Save & Play',
	ru: 'Сохранить и Играть',
});

export const lAccSettings = DefinedLocalization.define({
	default: 'Account settings',
	ru: 'Настройки аккаунта',
});
export const lAccDetails = DefinedLocalization.define({
	default: 'Account details',
	ru: 'Информация об аккаунте',
});
export const lAccID = DefinedLocalization.define({
	default: 'Account ID',
	ru: 'ID аккаунта',
});
export const lAccName = DefinedLocalization.define({
	default: 'Account name',
	ru: 'Имя аккаунта',
});
export const lAccNameHelp = DefinedLocalization.define({
	default: 'This name will be visible to other players',
	ru: 'Это имя будет видно другим игрокам',
});
export const lAccBirthday = DefinedLocalization.define({
	default: 'Date of birth',
	ru: 'Дата рождения',
});
export const lAccSocial = DefinedLocalization.define({
	default: 'Connected social accounts',
	ru: 'Подключённые аккаунты соц. сетей',
});
export const lAccSocialHelp = DefinedLocalization.define({
	default: 'If you remove social account, you won\'t be able to use it to sign-in to the game anymore.',
	ru: 'Если вы удалите аккаунт соц. сети, то вы более не сможете зайти через него в игру.',
});
export const lAccSocial1 = DefinedLocalization.define({
	default: 'Please do NOT connect any social sites that do not belong to you!',
	ru: 'НИКОГДА не подключайте аккаунты соц. сетей которые вам не принадлежат!',
});
export const lAccSocial2 = DefinedLocalization.define({
	default: 'Connecting social sites belonging to other people may result in unexpected account merge',
	ru: 'Подключение чужих аккаунтов соц. сетей может повлечь собой слияние обоих аккаунтов',
});
export const lAccSocial3 = DefinedLocalization.define({
	default: 'and loss of one or both accounts.',
	ru: ' и потерю одного или обоих из них.',
});
export const lAccSocial4 = DefinedLocalization.define({
	default: 'Please contact us if you accidentally merge your account with someone else.',
	ru: 'Свяжитесь с нами если вы случайно соединили свой аккаунт с чужим.',
});
export const lAccConnectSocial = DefinedLocalization.define({
	default: 'connect another social site to this account',
	ru: 'подключить ещё соц. сетей к этому аккаунту',
});
export const lAccConnectSuccess = DefinedLocalization.define({
	default: 'Account connected successfully',
	ru: 'Аккаунт был привязан успешно',
});
export const lAccRemoveSuccess = DefinedLocalization.define({
	default: 'Account removed successfully',
	ru: 'Аккаунт был отвязан успешно',
});
export const lAccPage = DefinedLocalization.define({
	default: 'Page',
	ru: 'Страница',
});
export const lAccPrevPage = DefinedLocalization.define({
	default: 'Previous page',
	ru: 'Назад',
});
export const lAccNextPage = DefinedLocalization.define({
	default: 'Next page',
	ru: 'Вперёд',
});
export const lAccHiddenPlayers = DefinedLocalization.define({
	default: 'Hidden players',
	ru: 'Скрытые игроки',
});
export const lAccUnhidePlayer = DefinedLocalization.define({
	default: 'unhide player',
	ru: 'Раскрыть игрока',
});
export const lAccNoHidden = DefinedLocalization.define({
	default: 'no hidden players',
	ru: 'вы никого не скрывали',
});

export const lAccSave = DefinedLocalization.define({
	default: 'Save',
	ru: 'Сохранить',
});
export const lAccSaved = DefinedLocalization.define({
	default: 'Changes saved',
	ru: 'Изменения сохранены',
});
export const lTermsOfServiceUrl = DefinedLocalization.define({
	default: '/termsofservice.html',
	ru: '/termsofserviceRU.html',
});
export const lPrivacyPolicyUrl = DefinedLocalization.define({
	default: 'privacypolicy.html',
	ru: 'privacypolicyRU.html',
});
export const lAccLoading = DefinedLocalization.define({
	default: 'loading...',
	ru: 'загрузка...',
});
export const lSupChatColor1a = DefinedLocalization.define({
	default: 'Use ',
	ru: 'Используйте команду',
});
export const lSupChatColor1b = DefinedLocalization.define({
	default: ' command to use supporter chat color.',
	ru: 'чтобы писать текстом саппортера.',
});

export const lSupChatColor2a = DefinedLocalization.define({
	default: 'Use ',
	ru: 'Используйте команды ',
});
export const lSupChatColor2b = DefinedLocalization.define({
	default: ' and ',
	ru: ' и ',
});
export const lSupChatColor2c = DefinedLocalization.define({
	default: 'commands to use lower tier supporter chat colors.',
	ru: 'чтобы писать текстом саппортера уровней ниже.',
});

export const supRewardTier = DefinedLocalization.define({
	default: 'Your reward tier:',
	ru: 'Ваш уровень награды:',
});
export const lSupRewardList = DefinedLocalization.define({
	default: 'Your rewards include:',
	ru: 'Ваш список включает в себя:',
});
export const lSupThank = DefinedLocalization.define({
	default: 'Thank you for your support!',
	ru: 'Благодарим за Вашу поддержку!',
});


export const lCharFrontHooves = DefinedLocalization.define({
	default: 'Front hooves',
	ru: 'Передние копыта',
});


export const lCharBackHooves = DefinedLocalization.define({
	default: 'Back hooves',
	ru: 'Задние копыта',
});


export const lPreviewOptions = DefinedLocalization.define({
	default: 'Preview options',
	ru: 'Настройки предпросмотра',
});

export const lRenderHold = DefinedLocalization.define({
	default: 'show held item',
	ru: 'показывать удерживаемый предмет',
});

export const lSecondShort = DefinedLocalization.define({
	default: 's',
	ru: 'сек'
});
//character-select
export const lCharNew = DefinedLocalization.define({
	default: 'new',
	ru: 'создать'
});
export const lCharEdit = DefinedLocalization.define({
	default: 'edit',
	ru: 'изменить'
});
export const lCharName = DefinedLocalization.define({
	default: 'Name of your character',
	ru: 'Введите имя персонажа'
});

export const lActivate = DefinedLocalization.define({
	default: 'Activate',
	ru: 'Активировать',
});

export const lJoinOnDiscord = DefinedLocalization.define({
	default: 'Join us on Discord!',
	ru: 'Подключайтесь к нам в Discord!',
});

export const lDiscordMain = DefinedLocalization.define({
	default: 'Ashes Town main Discord',
	ru: 'Ashes Town основной Discord',
});

export const lDiscordMainRu = DefinedLocalization.define({
	default: 'Ashes Town Russian Discord',
	ru: 'Ashes Town русскоязычный Discord',
});

export const lMonthsName = [
	DefinedLocalization.define({default: 'January', ru: 'Январь'}),
	DefinedLocalization.define({default: 'February ', ru: 'Февраль '}),
	DefinedLocalization.define({default: 'March', ru: 'Март'}),
	DefinedLocalization.define({default: 'April', ru: 'Апрель'}),
	DefinedLocalization.define({default: 'May', ru: 'Май'}),
	DefinedLocalization.define({default: 'June', ru: 'Июнь'}),
	DefinedLocalization.define({default: 'July', ru: 'Июль'}),
	DefinedLocalization.define({default: 'August', ru: 'Август'}),
	DefinedLocalization.define({default: 'September', ru: 'Сентябрь'}),
	DefinedLocalization.define({default: 'October', ru: 'Октябрь'}),
	DefinedLocalization.define({default: 'November', ru: 'Ноябрь'}),
	DefinedLocalization.define({default: 'December', ru: 'Декабрь'}),
];

//about.ts
export const lAboutTeam = DefinedLocalization.define({
	default: 'The Team',
	ru: 'Команда'
});
export const lAboutAdmins = DefinedLocalization.define({
	default: 'Game Staff',
	ru: 'Администраторы'
});
export const lAboutMods = DefinedLocalization.define({
	default: 'Game Moderators',
	ru: 'Модераторы'
});
export const lAboutOps = DefinedLocalization.define({
	default: 'Game Operators',
	ru: 'Операторы'
});
export const lAboutQa = DefinedLocalization.define({
	default: 'Quality Assurance',
	ru: 'Тестировщики'
});
export const lAboutMapdev = DefinedLocalization.define({
	default: 'Map Developers',
	ru: 'Разработчики карт'
});
export const lAboutPast = DefinedLocalization.define({
	default: 'Past Team Members',
	ru: 'Бывшие участники'
});
export const lAboutPT = DefinedLocalization.define({
	default: 'Original PonyTown Contributors',
	ru: 'Оригинальные контрибьютеры для PonyTown'
});
export const lSupport = DefinedLocalization.define({
	default: 'Support',
	ru: 'Поддержите',
});

export const lOr = DefinedLocalization.define({
	default: 'or',
	ru: 'или',
});
export const lLoadMore = DefinedLocalization.define({
	default: 'Load more',
	ru: 'Показать ещё',
});
