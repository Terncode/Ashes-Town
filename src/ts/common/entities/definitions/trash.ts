import * as sprites from '../../../generated/sprites';
import { WalkableState } from '../../interfaces/interfaces';
import { mixColliderRect, mixColliderRounded, mixInteract, mixWalkableFlags } from '../mixins';
import { n, doodad } from '../register';

export const trashPizzaBox = doodad(n('trashPizzaBox'), sprites.trash_pizzabox, 19, 3, 0, mixWalkableFlags(WalkableState.Walkable));

export const trashCan1 = doodad(n('trashCan1'), sprites.trash_can1, 4, 11, 0);
export const trashCan2 = doodad(n('trashCan2'), sprites.trash_can2, 5, 10, 0);
export const trashCan3 = doodad(n('trashCan3'), sprites.trash_can3, 4, 10, 0);
export const trashCan4 = doodad(n('trashCan4'), sprites.trash_can4, 10, 12, 0);
export const trashCan5 = doodad(n('trashCan5'), sprites.trash_can5, 6, 12, 0);
export const trashCan6 = doodad(n('trashCan6'), sprites.trash_can6, 6, 6, 0);
export const trashCan7 = doodad(n('trashCan7'), sprites.trash_can7, 6, 11, 0);
export const trashCan8 = doodad(n('trashCan8'), sprites.trash_can8, 5, 6, 0);
export const trashCan9 = doodad(n('trashCan9'), sprites.trash_can9, 5, 6, 0);
export const trashCan10 = doodad(n('trashCan10'), sprites.trash_can10, 6, 11, 0);
export const trashCan11 = doodad(n('trashCan11'), sprites.trash_can11, 4, 6, 0);
export const trashCan12 = doodad(n('trashCan12'), sprites.trash_can12, 6, 11, 0);

export const trashbin1 = doodad(n('trashbin1'), sprites.trashbin_trashbin1, 8, 16, 0,
	mixColliderRounded(-9, -2, 19, 9, 3, false));

export const trashbin2a = doodad(n('trashbin2a'), sprites.trashbin_trashbin2, 9, 38, 0,
	mixColliderRounded(-16, -12, 31, 15, 4), mixInteract(-9, -30, 17, 20, 1));

export const trashbin2b = doodad(n('trashsbin2b'), sprites.trashbin_trashbin2, 9, 38, 1,
	mixColliderRounded(-16, -12, 31, 15, 4), mixInteract(-9, -30, 17, 20, 1));

export const trashcontainer1 = doodad(n('trashcontainer1'), sprites.trashbin_trashcontainer, 37, 44, 0,
	mixColliderRect(-41, -20, 88, 21));

export const trashBychki1 = doodad(n('trashBychki1'), sprites.trash_cigs1, 5, -6, 0);
export const trashBychki2 = doodad(n('trashBychki2'), sprites.trash_cigs2, 5, -6, 0);
export const trashBychki3 = doodad(n('trashBychki3'), sprites.trash_cigs3, 7, -6, 0);
export const trashBychki4 = doodad(n('trashBychki4'), sprites.trash_cigs4, 13, -6, 0);

export const trashbottle1 = doodad(n('trashbottle1'), sprites.trash_bottle1, 7, 3, 0);
export const trashbottle2 = doodad(n('trashbottle2'), sprites.trash_bottle2, 7, 3, 0);
export const trashbottlebroken1 = doodad(n('trashbottlebroken1'),
	sprites.trash_bottlebroken1, 7, 4, 0);

export const trashbottlebroken2 = doodad(n('trashbottlebroken2'),
	sprites.trash_bottlebroken2, 7, 6, 0);

export const trashbottlebroken3 = doodad(n('trashbottlebroken3'),
	sprites.trash_bottlebroken3, 5, 6, 0);

export const trashbottlebroken4 = doodad(n('trashbottlebroken4'),
	sprites.trash_bottlebroken4, 6, 6, 0);

export const trashbottlebroken5 = doodad(n('trashbottlebroken5'),
	sprites.trash_bottlebroken5, 9, 4, 0);

export const cardboardbox = doodad(n('cardboardbox'), sprites.trash2$cardboardbox_box, 15, 38, 0,
	mixColliderRect(-15, -18, 31, 21));
