<script lang="ts">
	import { MODE_LABEL } from '#lib/domain/modes.ts';
	import { ERROR_PATTERN_LABELS } from '#lib/domain/formats/arithmetic.ts';
	import { dateTime, duration, RUN_STATUS, seconds, stars } from '#lib/format.ts';

	interface Props {
		run: {
			startedAt: Date;
			mode: keyof typeof MODE_LABEL;
			status: string;
			durationMs: number | null;
			stars: number | null;
			firstTryCorrect: number;
			tasksTotal: number;
		};
		events: {
			id: string;
			seq: number;
			label: string;
			solution: string;
			presentation: number;
			kind: string;
			given: string | null;
			correct: boolean;
			attempt: number;
			hintShown: boolean;
			solutionShown: boolean;
			ms: number | null;
			errorPattern: string | null;
		}[];
	}

	let { run, events }: Props = $props();
</script>

<p>
	{dateTime(run.startedAt)} · {MODE_LABEL[run.mode]} · {RUN_STATUS[run.status] ?? run.status} · Dauer
	{duration(run.durationMs)} · {stars(run.stars)} ·
	{run.firstTryCorrect} von {run.tasksTotal} sofort richtig
</p>

<div class="table-wrap">
	<table>
		<thead>
			<tr>
				<th class="num">#</th>
				<th>Aufgabe</th>
				<th>Antwort</th>
				<th>Ergebnis</th>
				<th class="num">Versuch</th>
				<th>Hilfe</th>
				<th class="num">Zeit</th>
				<th>Fehlermuster</th>
			</tr>
		</thead>
		<tbody>
			{#each events as e (e.id)}
				<tr class:ok={e.correct}>
					<td class="num">{e.seq}</td>
					<td>{e.label}{e.presentation > 1 ? ` (Wdh. ${e.presentation - 1})` : ''}</td>
					<td
						>{e.kind === 'timeout'
							? 'Zeit abgelaufen'
							: e.kind === 'unknown'
								? '? (weiß nicht)'
								: e.given}</td
					>
					<td>{e.correct ? 'richtig' : `falsch (Lösung ${e.solution})`}</td>
					<td class="num">{e.attempt}</td>
					<td>{e.solutionShown ? 'Lösung gezeigt' : e.hintShown ? 'Tipp gezeigt' : '–'}</td>
					<td class="num">{seconds(e.ms)}</td>
					<td>{e.errorPattern ? (ERROR_PATTERN_LABELS[e.errorPattern] ?? e.errorPattern) : ''}</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
	tr.ok td:nth-child(4) {
		color: var(--color-success);
		font-weight: 600;
	}
</style>
