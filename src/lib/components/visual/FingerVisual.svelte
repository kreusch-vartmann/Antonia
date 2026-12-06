<script lang="ts">
	import { FINGER_PATTERNS, type Finger } from '#lib/domain/quantity.ts';

	let { n, scale = 1 }: { n: number; scale?: number } = $props();

	const pattern = $derived(FINGER_PATTERNS[n] ?? { left: [], right: [] });
	const two = $derived(pattern.right.length > 0);
	const hands = $derived(two ? 2 : 1);

	const SKIN = '#f3c9a1';
	const LINE = '#7a5535';
	/** Base of a finger (x, y) and its length when stretched; the palm covers the base. */
	const FINGERS: Record<Finger, { x: number; y: number; len: number; dx: number; dy: number }> = {
		pinky: { x: 26, y: 84, len: 38, dx: 0, dy: -1 },
		ring: { x: 44, y: 80, len: 50, dx: 0, dy: -1 },
		middle: { x: 62, y: 78, len: 56, dx: 0, dy: -1 },
		index: { x: 80, y: 80, len: 50, dx: 0, dy: -1 },
		thumb: { x: 94, y: 112, len: 34, dx: 0.62, dy: -0.78 }
	};
	const ORDER: Finger[] = ['pinky', 'ring', 'middle', 'index', 'thumb'];
	const FOLDED = 14;

	function tip(f: Finger, up: boolean) {
		const g = FINGERS[f];
		const len = up ? g.len : FOLDED;
		return { x1: g.x, y1: g.y, x2: g.x + g.dx * len, y2: g.y + g.dy * len };
	}
</script>

<div class="visual">
	<!-- width/height are set explicitly: Safari collapses a viewBox-only SVG in a flex container -->
	<svg
		viewBox="0 0 {hands * 124} 140"
		width={Math.round(hands * 124 * scale)}
		height={Math.round(140 * scale)}
		style:max-width={scale > 1 ? '100%' : undefined}
		class="fingers"
		role="img"
		aria-label="Fingerbild"
	>
		{#each [pattern.left, pattern.right] as up, h (h)}
			{#if h === 0 || two}
				<g transform={h === 0 ? undefined : 'translate(248 0) scale(-1 1)'}>
					{#each ORDER as f (f)}
						{@const t = tip(f, up.includes(f))}
						<line {...t} stroke={LINE} stroke-width="17" stroke-linecap="round" />
					{/each}
					<rect x="14" y="76" width="76" height="58" rx="18" fill={LINE} />
					{#each ORDER as f (f)}
						{@const t = tip(f, up.includes(f))}
						<line {...t} stroke={SKIN} stroke-width="13" stroke-linecap="round" />
					{/each}
					<rect x="16" y="78" width="72" height="54" rx="16" fill={SKIN} />
				</g>
			{/if}
		{/each}
	</svg>
</div>

<style>
	.visual {
		flex: 1 1 100%;
		min-width: 0;
		display: flex;
		justify-content: center;
	}
	svg {
		display: block;
		flex: none;
		max-width: min(24rem, 100%);
		height: auto;
		max-height: 40vh;
		max-height: 40dvh;
	}
</style>
