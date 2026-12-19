<script lang="ts">
	import { RUN_MODES, MODE_LABEL } from '#lib/domain/modes.ts';
	import { groupSetRows } from '#lib/domain/assignmentOverview.ts';
	import { sectionsByClass } from '#lib/domain/groups.ts';
	import { dateTime, fullName, stars } from '#lib/format.ts';
	import type { PageProps } from './$types';
	import type { Snapshot } from './$types';

	let { data }: PageProps = $props();

	// which child/group entries are expanded; kept when navigating back from a detail page
	let openKeys = $state<string[]>([]);
	export const snapshot: Snapshot<string[]> = {
		capture: () => openKeys,
		restore: (v) => (openKeys = v)
	};

	const toggle = (key: string) =>
		(openKeys = openKeys.includes(key) ? openKeys.filter((k) => k !== key) : [...openKeys, key]);
	const isOpen = (key: string) => openKeys.includes(key);

	const sections = $derived(sectionsByClass(data.students, data.groups));
	const subgroups = $derived(data.groups.filter((g) => g.kind === 'subgroup'));
	const classById = $derived(new Map(data.groups.map((g) => [g.id, g])));
	const studentById = $derived(new Map(data.students.map((s) => [s.id, s])));
	const groupRows = (groupId: string) => {
		const g = classById.get(groupId);
		return g ? groupSetRows(data.rows, g.memberIds) : [];
	};
	const orderedMembers = (groupId: string) => {
		const g = classById.get(groupId);
		if (!g) return [];
		return g.memberIds
			.map((id) => studentById.get(id))
			.filter((s) => s !== undefined)
			.sort((a, b) => fullName(a).localeCompare(fullName(b), 'de'));
	};
</script>

<svelte:head><title>Zuweisungen – Antonia</title></svelte:head>

<h1>Zuweisungen</h1>
<p class="muted">
	Klicke auf ein Kind oder eine Gruppe, um die zugewiesenen Sets zu sehen. Die neuesten Zuweisungen
	stehen oben.
</p>

{#if data.students.length === 0}
	<p class="muted">Noch keine Kinder angelegt.</p>
{:else}
	{#each sections as sec (sec.key)}
		{@const groupKey = sec.key.startsWith('none') || sec.key === 'all' ? null : `g:${sec.key}`}
		{#if sec.name}<h2 class="class-name">{sec.name}</h2>{/if}
		{#if groupKey}
			<button
				type="button"
				class="fold"
				aria-expanded={isOpen(groupKey)}
				onclick={() => toggle(groupKey)}
			>
				<span class="arrow" aria-hidden="true">{isOpen(groupKey) ? '▾' : '▸'}</span>
				Gruppenübersicht {sec.name}
			</button>
			{#if isOpen(groupKey)}
				{@const gRows = groupRows(sec.key)}
				{#if gRows.length === 0}
					<p class="muted">Dieser Gruppe sind noch keine Sets zugewiesen.</p>
				{:else}
					<div class="table-wrap">
						<table>
							<thead>
								<tr>
									<th>Set</th>
									{#each orderedMembers(sec.key) as m (m.id)}<th>{fullName(m)}</th>{/each}
								</tr>
							</thead>
							<tbody>
								{#each gRows as row (row.setId)}
									<tr class:muted={row.archived}>
										<td>
											{#if row.setEditable}<a href="/lehrkraft/sets/{row.setId}">{row.setName}</a
												>{:else}{row.setName}{/if}
											{#if row.archived}<span class="tag">beendet</span>{/if}
										</td>
										{#each orderedMembers(sec.key) as m (m.id)}
											{@const cell = row.cells[m.id]}
											<td>
												{#if cell === null}
													<span class="muted small">nicht zugewiesen</span>
												{:else if cell.runs === 0}
													<span aria-label="noch nicht gefahren">—</span>
												{:else}
													<a class="cell" href="/lehrkraft/auswertung/laeufe/{m.id}/{row.setId}">
														<span>{cell.runs}×</span>
														<span class="stars">{stars(cell.bestStars ?? 0)}</span>
													</a>
												{/if}
											</td>
										{/each}
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{/if}
			{/if}
		{/if}
		<div class="table-wrap">
			<table>
				<tbody>
					{#each sec.students as s (s.id)}
						{@const key = `s:${s.id}`}
						{@const rows = data.rows[s.id] ?? []}
						<tr>
							<td>
								<button
									type="button"
									class="fold"
									aria-expanded={isOpen(key)}
									disabled={rows.length === 0}
									onclick={() => toggle(key)}
								>
									<span class="arrow" aria-hidden="true">{isOpen(key) ? '▾' : '▸'}</span>
									{fullName(s)}
									<span class="count"
										>· {rows.length === 0
											? 'keine Zuweisungen'
											: `${rows.length} ${rows.length === 1 ? 'Set' : 'Sets'}`}</span
									>
								</button>
							</td>
						</tr>
						{#if isOpen(key) && rows.length > 0}
							<tr>
								<td colspan="1">
									<div class="table-wrap">
										<table>
											<thead>
												<tr>
													<th>Set</th>
													{#each RUN_MODES as m (m)}<th>{MODE_LABEL[m]}</th>{/each}
													<th>Zuletzt bearbeitet</th>
												</tr>
											</thead>
											<tbody>
												{#each rows as row (row.setId)}
													<tr class:muted={row.archived}>
														<td>
															{#if row.setEditable}<a href="/lehrkraft/sets/{row.setId}"
																	>{row.setName}</a
																>{:else}{row.setName}{/if}
															{#if row.archived}<span class="tag">beendet</span>{/if}
														</td>
														{#each RUN_MODES as m (m)}
															{@const cell = row.byMode[m]}
															<td>
																{#if cell && cell.runs > 0}
																	<a
																		class="cell"
																		href="/lehrkraft/auswertung/laeufe/{s.id}/{row.setId}?mode={m}"
																	>
																		<span>{cell.runs}×</span>
																		<span class="stars">{stars(cell.bestStars ?? 0)}</span>
																	</a>
																{:else}
																	<span aria-label="noch nicht gefahren">—</span>
																{/if}
															</td>
														{/each}
														<td>{dateTime(row.lastRunAt)}</td>
													</tr>
												{/each}
											</tbody>
										</table>
									</div>
								</td>
							</tr>
						{/if}
					{/each}
				</tbody>
			</table>
		</div>
	{/each}

	{#if subgroups.length > 0}
		<h2 class="class-name">Untergruppen</h2>
		{#each subgroups as g (g.id)}
			{@const key = `g:${g.id}`}
			<button type="button" class="fold" aria-expanded={isOpen(key)} onclick={() => toggle(key)}>
				<span class="arrow" aria-hidden="true">{isOpen(key) ? '▾' : '▸'}</span>
				{g.name} ({g.memberIds.length})
			</button>
			{#if isOpen(key)}
				{@const gRows = groupRows(g.id)}
				{#if gRows.length === 0}
					<p class="muted">Dieser Gruppe sind noch keine Sets zugewiesen.</p>
				{:else}
					<div class="table-wrap">
						<table>
							<thead>
								<tr>
									<th>Set</th>
									{#each orderedMembers(g.id) as m (m.id)}<th>{fullName(m)}</th>{/each}
								</tr>
							</thead>
							<tbody>
								{#each gRows as row (row.setId)}
									<tr class:muted={row.archived}>
										<td>
											{#if row.setEditable}<a href="/lehrkraft/sets/{row.setId}">{row.setName}</a
												>{:else}{row.setName}{/if}
											{#if row.archived}<span class="tag">beendet</span>{/if}
										</td>
										{#each orderedMembers(g.id) as m (m.id)}
											{@const cell = row.cells[m.id]}
											<td>
												{#if cell === null}
													<span class="muted small">nicht zugewiesen</span>
												{:else if cell.runs === 0}
													<span aria-label="noch nicht gefahren">—</span>
												{:else}
													<a class="cell" href="/lehrkraft/auswertung/laeufe/{m.id}/{row.setId}">
														<span>{cell.runs}×</span>
														<span class="stars">{stars(cell.bestStars ?? 0)}</span>
													</a>
												{/if}
											</td>
										{/each}
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{/if}
			{/if}
		{/each}
	{/if}
{/if}

<style>
	.class-name {
		margin: var(--space-6) 0 var(--space-2);
		font-size: 1.15rem;
	}
	.fold {
		display: inline-flex;
		align-items: baseline;
		gap: var(--space-2);
		min-height: 2.5rem;
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		color: inherit;
		cursor: pointer;
		text-align: left;
	}
	.fold:disabled {
		cursor: default;
		color: var(--color-muted);
	}
	.fold:focus-visible {
		outline: 3px solid var(--color-focus);
		outline-offset: 2px;
	}
	.arrow {
		display: inline-block;
		width: 1.2rem;
	}
	.count {
		font-weight: 400;
		color: var(--color-muted);
	}
	.cell {
		display: inline-flex;
		flex-direction: column;
		text-decoration: none;
	}
</style>
