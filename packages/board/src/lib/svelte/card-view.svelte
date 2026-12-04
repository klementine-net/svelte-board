<script lang="ts">
	import type { CardRecord } from '../core.ts';

	/* A plain card: its title. Also what a card of a kind without a view here is drawn as. */
	let { card }: { card: CardRecord } = $props();
</script>

<span class="kb-card-title">{card.title}</span>
