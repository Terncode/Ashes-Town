function msToNextFullHour() {
	const now = new Date();
	const date = new Date();

	date.setMilliseconds(0);
	date.setSeconds(0);
	date.setMinutes(0);
	date.setHours(date.getHours() + 1);
	return date.getTime() - now.getTime();
}

export function onEveryHour(callback: () => void) {
	let timeout: NodeJS.Timeout | undefined;

	const clear = () => {
		if (timeout) {
			clearTimeout(timeout);
			timeout = undefined;
		}
	};

	const squedule = () => {
		clear();
		timeout = setTimeout(() => {
			squedule();
			callback();
		}, msToNextFullHour() + 1);
	};

	squedule();
	return {
		destroy: clear,
	};
}
