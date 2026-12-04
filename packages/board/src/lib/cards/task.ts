/* A task: a card with a tick. Its tone is `done` once ticked. */

import { CardUtil, type BoardPlugin, type KindCard } from '../core/card-util.ts';
import { BoardError } from '../core/errors.ts';
import type { KindProps } from '../core/model.ts';

export type TaskProps = { done: boolean };

export class TaskCardUtil extends CardUtil<TaskProps> {
	static override kind = 'task';

	override defaultProps(): TaskProps {
		return { done: false };
	}

	override checkProps(props: KindProps): TaskProps {
		if (props.done !== undefined && typeof props.done !== 'boolean') {
			throw new BoardError('bad_props', 'a task is done or not: true or false');
		}
		return { done: props.done === true };
	}

	override tone(card: KindCard<TaskProps>) {
		return card.props.done ? 'done' : undefined;
	}
}

export const taskPlugin: BoardPlugin = { name: 'task', cards: [TaskCardUtil] };
