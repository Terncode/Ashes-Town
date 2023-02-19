import { last } from './utils';

function isNumber(char: string) {
	const number = parseInt(char, 10);
	return !isNaN(number);
}

const priorities = new Map<string, number>();
priorities.set('(', 4);
priorities.set(')', 4);
priorities.set('^', 3);
priorities.set('*', 2);
priorities.set('/', 2);
priorities.set('+', 1);
priorities.set('-', 1);

function getPriority(char: string) {
	return priorities.get(char) || -1;
}

function filterOutNumbers(expression: string) {
	const buffer: string[] = [];
	const lastReadNumberQueue: string[] = [];

	const updateNumbers = () => {
		const number = lastReadNumberQueue.join('');
		lastReadNumberQueue.length = 0;
		if (number) {
			if (!isNaN(parseFloat(number))) {
				buffer.push(number);
			} else {
				throw new Error('malformed number');
			}
		}
	};

	for (let i = 0; i < expression.length; i++) {
		const char = expression[i];
		if (isNumber(char) || char === '.' || (i === 0 && char === '-') ||
		(priorities.has(last(buffer) || '') && char === '-' ) ) {
			lastReadNumberQueue.push(char);
		} else {
			updateNumbers();
			buffer.push(char);
		}
	}
	updateNumbers();
	return buffer;
}

function processExpression(expression: string) {
	const preExpression = filterOutNumbers(expression);
	const postExpression: string[] = [];
	const stack: string[] = [];
	while (preExpression.length) {
		const read = preExpression.shift()!;
		if (read !== ')') {
			if (isNumber(read)) {
				postExpression.push(read);
			}
			else if (read === '(') {
				stack.push(read);
			} else {
				while (stack.length && getPriority(read) <= getPriority(last(stack)!) &&
				 last(stack) !== '(') {
					const op = last(stack)!;
					stack.pop();
					postExpression.push(op);
				}
				stack.push(read);
			}
		}  else {
			let op = last(stack)!;
			stack.pop();
			while (op && op !== '(') {
				postExpression.push(op);
				op = last(stack)!;
				stack.pop();
			}
		}
	}
	while (stack.length) {
		const op = last(stack)!;
		stack.pop();
		postExpression.push(op);
	}
	return postExpression;
}

function getResult(postExpressionQueue: string[]) {
	const stackCalc: number[] = [];
	while (postExpressionQueue.length) {
		const read = postExpressionQueue.shift()!;
		if (isNumber(read)) {
			const n = parseFloat(read);
			stackCalc.push(n);
		} else {
			const second = stackCalc.pop()!;
			const first = stackCalc.pop()!;
			let result = 0;

			switch (read) {
				case '+':
					result = first + second;
					break;
				case '-':
					result = first - second;
					break;
				case '*':
					result = first * second;
					break;
				case '/':
					result = first / second;
					break;
				case '^':
					result = Math.pow(first, second);
					break;
				default:
					break;
			}
			stackCalc.push(result);
		}
	}
	if (stackCalc.length === 1) {
		return stackCalc[0];
	}
	throw new Error('Failed to calculate');
}

function validateNumber(number: number) {
	if (isNaN(number)) {
		throw new Error('Not a number');
	}
	return number;
}

export function fixStringForCalculation(expression: string) {
	return expression.replace(/[^0-9()^*/+-.]/g, '');
}

export function canEvaluateMathExpression(expression: string) {
	const res = /[()^*/+-]/g.test(expression.substring(1));
	return res;
}

export function calculateMathExpression(expression: string) {
	expression = fixStringForCalculation(expression);
	if (/[()^*/+-]/g.test(expression)) {
		const postFixed = processExpression(expression);
		return validateNumber(getResult(postFixed));
	} else {
		return validateNumber(parseFloat(expression));
	}
}
