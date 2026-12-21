<script lang="ts">
	import Alien from '#lib/components/rocket/Alien.svelte';
	import AlienPhoto from '#lib/components/rocket/AlienPhoto.svelte';
	import IconButton from '#lib/components/IconButton.svelte';
	import { dateTime } from '#lib/format.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>{data.species.name} – Antonia</title></svelte:head>

<main class="alien-page">
	<p class="row">
		<IconButton icon="trophy" label="Zur Vitrine" href="/ueben/vitrine" />
		<IconButton icon="home" label="Zur Übersicht" href="/ueben" />
	</p>
	<header class="head">
		<div class="pic"><Alien species={data.species.id} pose="wave" /></div>
		<div>
			<h1>{data.species.name}</h1>
			<p>{data.photos.length} {data.photos.length === 1 ? 'Foto' : 'Fotos'}</p>
		</div>
	</header>
	<ul class="photos">
		{#each data.photos as p (p.id)}
			<li>
				<a href="/ueben/vitrine/{p.id}">
					<AlienPhoto species={data.species.id} pose={p.pose} kind={p.kind} label />
					<span class="set">{p.setName}</span>
					<span class="meta">{dateTime(p.earnedAt)} Uhr{p.isNew ? ' · neu entdeckt' : ''}</span>
				</a>
			</li>
		{/each}
	</ul>
</main>

<style>
	.alien-page {
		max-width: 60rem;
		margin: 0 auto;
		padding: var(--space-4);
	}
	.head {
		display: flex;
		align-items: center;
		gap: var(--space-4);
	}
	.pic {
		width: 7rem;
	}
	.photos {
		list-style: none;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
		gap: var(--space-4);
	}
	.photos a {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
		color: inherit;
		text-decoration: none;
		text-align: center;
	}
	.set {
		font-weight: 700;
	}
	.meta {
		color: var(--color-muted);
		font-size: 0.85rem;
	}
</style>
