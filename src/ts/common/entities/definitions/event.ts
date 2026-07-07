import * as sprites from '../../../generated/sprites';
import { registerMix, n, doodad, decal } from '../register';
import { EntityFlags } from '../../interfaces/interfaces';
import { mixAnimation, mixColliderRounded, mixFlags } from '../mixins';

//event specific objects
export const balloonsFloor = doodad(n('balloonsFloor'), sprites.event$balloons_groupfloor, 14, 11, 0);
export const balloonsFloor2 = doodad(n('balloonsFloor2'), sprites.event$balloons_groupfloor2, 26, 8, 0);
export const balloonsFloor3 = doodad(n('balloonsFloor3'), sprites.event$balloons_groupfloor3, 44, 8, 0);

export const balloonsTied1 = doodad(n('balloonsTied_1'), sprites.event$balloons_grouptied, 13, 48, 0);
export const balloonsTied2 = doodad(n('balloonsTied_2'), sprites.event$balloons_grouptied, 13, 48, 1);
export const balloonsTied2u1 = doodad(n('balloonsTied2_1'), sprites.event$balloons_grouptied2, 13, 56, 0);
export const balloonsTied2u2 = doodad(n('balloonsTied2_2'), sprites.event$balloons_grouptied2, 13, 56, 1);
export const balloonsTied3u1 = doodad(n('balloonsTied3_1'), sprites.event$balloons_grouptied3, 16, 68, 0);
export const balloonsTied3u2 = doodad(n('balloonsTied3_2'), sprites.event$balloons_grouptied3, 16, 68, 1);
export const balloonsTied4u1 = doodad(n('balloonsTied4_1'), sprites.event$balloons_grouptied4, 16, 72, 0);
export const balloonsTied4u2 = doodad(n('balloonsTied4_2'), sprites.event$balloons_grouptied4, 16, 72, 1);

export const balloonLargeFloor = doodad(n('balloonLargeFloor'), sprites.event$balloons_largefloor, 10, 10, 0);
export const balloonLargeFloor2 = doodad(n('balloonLargeFloor2'), sprites.event$balloons_largefloor, 10, 10, 1);
export const balloonLargeFloor3 = doodad(n('balloonLargeFloor3'), sprites.event$balloons_largefloor, 10, 10, 2);
export const balloonMediumFloor = doodad(n('balloonMediumFloor'), sprites.event$balloons_mediumfloor, 8, 10, 0);
export const balloonMediumFloor2 = doodad(n('balloonMediumFloor2'), sprites.event$balloons_mediumfloor, 8, 10, 1);
export const balloonMediumFloor3 = doodad(n('balloonMediumFloor3'), sprites.event$balloons_mediumfloor, 8, 10, 2);
export const balloonSmallFloor = doodad(n('balloonSmallFloor'), sprites.event$balloons_smallfloor, 8, 9, 0);
export const balloonSmallFloor2 = doodad(n('balloonSmallFloor2'), sprites.event$balloons_smallfloor, 8, 9, 1);
export const balloonSmallFloor3 = doodad(n('balloonSmallFloor3'), sprites.event$balloons_smallfloor, 8, 9, 2);

export const balloonLargeTied = doodad(n('balloonLargeTied'), sprites.event$balloons_largetied, 8, 51, 0);
export const balloonLargeTied2 = doodad(n('balloonLargeTied2'), sprites.event$balloons_largetied, 8, 51, 1);
export const balloonLargeTied3 = doodad(n('balloonLargeTied3'), sprites.event$balloons_largetied, 8, 51, 2);
export const balloonMediumTied = doodad(n('balloonMediumTied'), sprites.event$balloons_mediumtied, 7, 46, 0);
export const balloonMediumTied2 = doodad(n('balloonMediumTied2'), sprites.event$balloons_mediumtied, 7, 46, 1);
export const balloonMediumTied3 = doodad(n('balloonMediumTied3'), sprites.event$balloons_mediumtied, 7, 46, 2);
export const balloonSmallTied = doodad(n('balloonSmallTied'), sprites.event$balloons_smalltied, 8, 41, 0);
export const balloonSmallTied2 = doodad(n('balloonSmallTied2'), sprites.event$balloons_smalltied, 8, 41, 1);
export const balloonSmallTied3 = doodad(n('balloonSmallTied3'), sprites.event$balloons_smalltied, 8, 41, 2);

export const eventConfetti = decal(n('eventConfetti'), sprites.event$confetti_1, 0);
export const eventConfetti2 = decal(n('eventConfetti2'), sprites.event$confetti_2, 0);
export const eventConfetti3 = decal(n('eventConfetti3'), sprites.event$confetti_3, 0);
export const eventConfetti4 = decal(n('eventConfetti4'), sprites.event$confetti_4, 0);
export const eventConfetti5 = decal(n('eventConfetti5'), sprites.event$confetti_5, 0);

export const eventConfettiPile = decal(n('eventConfettiPile'), sprites.event$confetti_eventconfetti_pile1, 0);
export const eventConfettiPile2 = decal(n('eventConfettiPile2'), sprites.event$confetti_eventconfetti_pile2, 0);
export const eventConfettiPile3 = decal(n('eventConfettiPile3'), sprites.event$confetti_eventconfetti_pile3, 0);
export const eventConfettiPile4 = decal(n('eventConfettiPile4'), sprites.event$confetti_eventconfetti_pile4, 0);

export const partyBannerSolid = doodad(n('partyBannerSolid'), sprites.event$partybanner_partybannersolid, 29, 80, 0);
export const partyBannerSolid2 = doodad(n('partyBannerSolid2'), sprites.event$partybanner_partybannersolid, 29, 80, 1);
export const partyBannerDual = doodad(n('partyBannerDual'), sprites.event$partybanner_partybannerbi, 29, 80, 0);
export const partyBannerDual2 = doodad(n('partyBannerDual2'), sprites.event$partybanner_partybannerbi, 29, 80, 1);

const speakerCollider = mixColliderRounded(-17, -4, 34, 20, 5);
export const speakerAngled = doodad(n('speakerAngles'), sprites.event$speakers_angled, 21, 36, 0, speakerCollider);
export const speakerFront = doodad(n('speakerFront'), sprites.event$speakers_front, 20, 35, 0, speakerCollider);
export const speakerSide = doodad(n('speakerSide'), sprites.event$speakers_side, 13, 39, 0, speakerCollider);

export const eventStageEnd = doodad(n('eventStage_end'), sprites.event$stage_eventstage_end, 23, 0, 0);
export const eventStageMiddle = doodad(n('eventStage_middle'), sprites.event$stage_eventstage_middle, 23, 0, 0);
export const eventStageStairs = doodad(n('eventStage_stairs'), sprites.event$stage_eventstage_stairs, 23, 0, 0);
export const eventStageRail = doodad(n('eventStage_rail'), sprites.event$stage_eventstage_rail, 19, 27, 0);
export const eventStageRail2 = doodad(n('eventStage_rail2'), sprites.event$stage_eventstage_rail2, 19, 27, 0);

export const eventTerminal = doodad(n('eventTerminal'), sprites.event_eventterminal, 32, 56, 0);
export const eventMicrophone = doodad(n('eventMicrophone'), sprites.event_microphone_tall, 3, 33, 0);
export const eventQuestSign = doodad(n('eventQuestSign'), sprites.event_questsign, 13, 15, 0);

export const eventScreen = registerMix(n('eventScreen'),
	mixAnimation(sprites.event_eventterminal_screen, 2, 29, 47, { lightSprite: sprites.eventterminal_screen_light }),
	mixFlags(EntityFlags.StaticY));

const coolerLargeCollider = mixColliderRounded(-17, -4, 34, 15, 5);
const coolerSmallCollider = mixColliderRounded(-14, -2, 28, 10, 5);
export const coolerAngledOpenLarge = doodad(n('coolerAngledOpenLarge'), sprites.cooler_angledopenLarge, 20, 40, 0, coolerLargeCollider);
export const coolerAngledOpenLarge2 = doodad(n('cooler_angled_open_large2'), sprites.cooler_angledopenLarge2, 20, 40, 0, coolerLargeCollider);
export const coolerAngledOpenSmall = doodad(n('cooler_angled_open_small'), sprites.cooler_angledopenSmall, 17, 38, 0, coolerSmallCollider);
export const coolerAngledOpenSmall2 = doodad(n('cooler_angled_open_small2'), sprites.cooler_angledopenSmall2, 17, 38, 0, coolerSmallCollider);

export const coolerFrontOpenLarge = doodad(n('cooler_front_open_large'), sprites.cooler_frontopenLarge, 19, 39, 0, coolerLargeCollider);
export const coolerFrontOpenLarge2 = doodad(n('cooler_front_open_large2'), sprites.cooler_frontopenLarge2, 19, 39, 0, coolerLargeCollider);
export const coolerFrontOpenSmall = doodad(n('cooler_front_open_small'), sprites.cooler_frontopenSmall, 15, 37, 0, coolerSmallCollider);
export const coolerFrontOpenSmall2 = doodad(n('cooler_front_open_small2'), sprites.cooler_frontopenSmall2, 15, 37, 0, coolerSmallCollider);

export const coolerFrontClosedLarge = doodad(n('cooler_front_closed_large'), sprites.cooler_frontclosedLarge, 19, 26, 0, coolerLargeCollider);
export const coolerFrontClosedLarge2 = doodad(n('cooler_front_closed_large2'), sprites.cooler_frontclosedLarge2, 19, 26, 0, coolerLargeCollider);

export const drinkAngleLarge = doodad(n('drink_angle_large'), sprites.cooler_drinkangledLarge, 14, 35, 0);
export const drinkAngleLarge2 = doodad(n('drink_angle_large2'), sprites.cooler_drinkangledLarge2, 14, 35, 0);
export const drinkAngleSmall = doodad(n('drink_angle_small'), sprites.cooler_drinkangledSmall, 10, 29, 0);
export const drinkAngleSmall2 = doodad(n('drink_angle_small2'), sprites.cooler_drinkangledSmall2, 10, 29, 0);

export const drinkFrontLarge = doodad(n('drink_front_large'), sprites.cooler_drinkfrontLarge, 17, 33, 0);
export const drinkFrontLarge2 = doodad(n('drink_front_large2'), sprites.cooler_drinkfrontLarge2, 17, 33, 0);
export const drinkFrontSmall = doodad(n('drink_front_small'), sprites.cooler_drinkfrontSmall, 12, 30, 0);
export const drinkFrontSmall2 = doodad(n('drink_front_small2'), sprites.cooler_drinkfrontSmall2, 12, 30, 0);

export const floorStripeHorizontalYellow = decal(n('floorStripeHorizontalYellow'), sprites.floorarrow_horizontal, 0);
export const floorStripeVerticalYellow = decal(n('floorStripeVerticalYellow'), sprites.floorarrow_vertical, 0);
export const floorStripeAngle1Yellow = decal(n('floorStripeAngle1Yellow'), sprites.floorarrow_angle1, 0);
export const floorStripeAngle2Yellow = decal(n('floorStripeAngle2Yellow'), sprites.floorarrow_angle2, 0);

export const floorStripeHorizontalBlue = decal(n('floorStripeHorizontalBlue'), sprites.floorarrow_horizontal, 1);
export const floorStripeVerticalBlue = decal(n('floorStripeVerticalBlue'), sprites.floorarrow_vertical, 1);
export const floorStripeAngle1Blue = decal(n('floorStripeAngle1Blue'), sprites.floorarrow_angle1, 1);
export const floorStripeAngle2Blue = decal(n('floorStripeAngle2Blue'), sprites.floorarrow_angle2, 1);

export const floorStripeHorizontalRed = decal(n('floorStripeHorizontalRed'), sprites.floorarrow_horizontal, 2);
export const floorStripeVerticalRed = decal(n('floorStripeVerticalRed'), sprites.floorarrow_vertical, 2);
export const floorStripeAngle1Red = decal(n('floorStripeAngle1Red'), sprites.floorarrow_angle1, 2);
export const floorStripeAngle2Red= decal(n('floorStripeAngle2Red'), sprites.floorarrow_angle2, 2);

export const eventDirectionalSign = doodad(n('eventDirectionalSign'), sprites.event_eventDirectionalsign, 15, 38, 0);

export const eventTitleSign = registerMix(n('eventTitleSign'),
	mixAnimation(sprites.event_eventtitleSign, 4, 48, 70, { lightSprite: sprites.eventtitleSign_light }),
	mixColliderRounded(-50, 0, 100, 5, 3, true),
	mixFlags(EntityFlags.Interactive));

export const eventTitleSign2 = registerMix(n('eventTitleSign2'),
	mixAnimation(sprites.event_eventtitleSign2, 4, 48, 70, { lightSprite: sprites.eventtitleSign2_light }),
	mixColliderRounded(-50, 0, 100, 5, 3, true),
	mixFlags(EntityFlags.Interactive));

export const eventFigurine1 = doodad(n('eventFigurine1'), sprites.event2$Figurines_1, 5, 13, 0);
export const eventFigurine2 = doodad(n('eventFigurine2'), sprites.event2$Figurines_2, 5, 13, 0);
export const eventFigurine3 = doodad(n('eventFigurine3'), sprites.event2$Figurines_3, 5, 13, 0);
export const eventFigurine4 = doodad(n('eventFigurine4'), sprites.event2$Figurines_4, 5, 14, 0);
export const eventFigurine5 = doodad(n('eventFigurine5'), sprites.event2$Figurines_5, 5, 13, 0);

export const eventLittlepipStandee = doodad(n('eventLittlepipStandee'), sprites.event2_littlepipStandee, 22, 51, 0, mixColliderRounded(-15, -2, 30, 10, 5));

export const eventLittlepipPlush = doodad(n('eventLittlepipPlush'), sprites.event2_littlepipPlush, 16, 25, 0);
export const eventLittlepipPlush2 = doodad(n('eventLittlepipPlush2'), sprites.event2_littlepipPlush2, 15, 22, 0);

export const eventProjectorScreen = doodad(n('eventProjectorScreen'), sprites.metal$stableConference_projectorscreenEvent, 51, 73, 0, mixColliderRounded(-50, 0, 100, 5, 3, true));
export const eventProjectorScreen2 = doodad(n('eventProjectorScreen2'), sprites.metal$stableConference_projectorscreenEvent2, 51, 73, 0, mixColliderRounded(-50, 0, 100, 5, 3, true));
