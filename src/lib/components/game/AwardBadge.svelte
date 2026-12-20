<script lang="ts">
	import Trophy from '../Trophy.svelte';
	import Icon from '../Icon.svelte';
	import { SCENARIOS, type AwardKind, type GameScenario } from '#lib/domain/scenarios.ts';

	interface Props {
		scenario: GameScenario;
		/** null: the mode has no prize (race "Bestzeit jagen": stopwatch). */
		kind: AwardKind | null;
		/** Width in px; fills the container when omitted. */
		size?: number;
		label?: boolean;
	}

	let { scenario, kind, size, label = false }: Props = $props();

	const COLOR: Record<AwardKind, { main: string; dark: string }> = {
		bronze: { main: '#c27c43', dark: '#8d5528' },
		silver: { main: '#b4bcc6', dark: '#7d8792' },
		gold: { main: '#e8b218', dark: '#b07f08' },
		record: { main: '#5b8fd9', dark: '#2f5fa8' }
	};
	const name = $derived(label && kind ? SCENARIOS[scenario].texts.awardLabel(kind) : undefined);
</script>

{#if kind === null || (scenario === 'race' && kind === 'record')}
	<span class="stopwatch" style:width={size ? `${size}px` : undefined}
		><Icon name="stopwatch" size={size ?? 30} /></span
	>
{:else if scenario === 'race' && kind !== 'record'}
	<Trophy {kind} {size} {label} />
{:else}
	{@const c = COLOR[kind]}
	<svg
		viewBox="0 0 40 40"
		style:width={size ? `${size}px` : '100%'}
		role={name ? 'img' : undefined}
		aria-label={name}
		aria-hidden={name ? undefined : 'true'}
	>
		{#if scenario === 'rocket'}
			<!-- photo with a coloured frame -->
			<rect
				x="3"
				y="6"
				width="34"
				height="28"
				rx="3"
				fill={c.main}
				stroke={c.dark}
				stroke-width="2"
			/>
			<rect x="8" y="11" width="24" height="18" fill="#1f2a4d" />
			<circle cx="14" cy="16" r="1" fill="#fff" /><circle cx="27" cy="14" r="1" fill="#fff" />
			<ellipse cx="20" cy="31" rx="14" ry="6" fill="#7ac943" />
			<circle cx="20" cy="22" r="4" fill="#a879e0" />
			{#if kind === 'record'}<circle
					cx="33"
					cy="9"
					r="5"
					fill="#fff"
					stroke={c.dark}
					stroke-width="2"
				/>{/if}
		{:else}
			<!-- seal of a certificate -->
			<path
				d="M13 26 L9 38 L15 35 L18 39 L20 28 M27 26 L31 38 L25 35 L22 39 L20 28"
				fill={c.dark}
			/>
			<circle cx="20" cy="17" r="14" fill={c.main} stroke={c.dark} stroke-width="2.5" />
			<polygon
				points="20,8 22.6,14 29,14.4 24,18.5 25.7,25 20,21.4 14.3,25 16,18.5 11,14.4 17.4,14"
				fill="#fff"
				opacity="0.8"
			/>
		{/if}
	</svg>
{/if}

<style>
	.stopwatch {
		display: inline-flex;
		justify-content: center;
		color: #5b8fd9;
	}
</style>
