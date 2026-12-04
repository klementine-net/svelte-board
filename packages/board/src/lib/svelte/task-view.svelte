<script lang="ts">
	import type { TaskProps } from '../core.ts';
	import type { CardViewProps } from './plugin.ts';

	/* A task: a round tick and the title. The tick is a checkbox named by the title. */
	let { card, editor }: CardViewProps<TaskProps> = $props();
</script>

<button
	type="button"
	class="kb-task-tick"
	role="checkbox"
	aria-checked={card.props.done}
	aria-label={card.title}
	onclick={() => editor.setProps(card.id, { done: !card.props.done })}
>
	<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8.5l2.8 2.8L12 5.5" /></svg>
</button>
<span class="kb-card-title">{card.title}</span>
