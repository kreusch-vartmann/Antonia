<script lang="ts">
	let { n, scale = 1 }: { n: number; scale?: number } = $props();

	/** The pictures are drawn at one common scale, so a fist is smaller than two open hands. */
	const IMAGES = import.meta.glob<string>('../../assets/fingers/*.webp', {
		eager: true,
		query: '?url',
		import: 'default'
	});
	/** Size of the pictures in pixels at `scale` 1: width and height of the files × 0.5. */
	const SIZES: Record<number, [number, number]> = {
		0: [142, 208],
		1: [213, 280],
		2: [178, 291],
		3: [156, 290],
		4: [156, 306],
		5: [191, 306],
		6: [439, 313],
		7: [425, 304],
		8: [425, 304],
		9: [371, 306],
		10: [468, 299]
	};

	const src = $derived(IMAGES[`../../assets/fingers/${n}.webp`]);
	const size = $derived(SIZES[n] ?? SIZES[0]);
</script>

<div class="visual">
	{#if src}
		<img
			{src}
			alt="Fingerbild"
			width={Math.round(size[0] * 0.5 * scale)}
			height={Math.round(size[1] * 0.5 * scale)}
			class="fingers"
		/>
	{/if}
</div>

<style>
	.visual {
		flex: 1 1 100%;
		min-width: 0;
		display: flex;
		justify-content: center;
	}
	img {
		display: block;
		flex: none;
		max-width: min(24rem, 100%);
		height: auto;
		max-height: 40vh;
		max-height: 40dvh;
		object-fit: contain;
	}
</style>
