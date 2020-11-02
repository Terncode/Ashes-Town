import { Injectable } from '@angular/core';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';

@Injectable({providedIn: 'root'})

export class ActionsCommon {
	// An functions that links all containers on DragDrop
	actionsDropListDropped(event: CdkDragDrop<string[]>) {
		if (event.previousContainer === event.container) { // If it's all in the same container
			moveItemInArray(event.container.data, event.previousIndex, event.currentIndex); // Just move
		} else {
			event.container.data.splice(event.currentIndex, 0, event.item.data); // Add to new list container
		}
	}
}
