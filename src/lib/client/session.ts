// Session start + small helpers shared by the day page and the session screen.
import { ulid } from './ulid';
import { putSession, type LocalSession, type PlannedExercise, type LogFormat } from './idb';
import type { SessionRow } from '$lib/content/types';

/** Local ISO date (YYYY-MM-DD) in the device's timezone. */
export function today(): string {
	const d = new Date();
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const WEEK_ROW = /^week\s+(\w+)$/i;
const SESSION_ROW = /^session\s*\d+/i;

const CLIMB = /climb|hangboard|boulder|\bv\d/;
const CARDIO = /cardio/;
const RIDE = /ride|bike|cycl|\bz2\b|zone 2|endurance|tempo|vo2|threshold|\brun\b|jog|hike/;

/** Infer how a movement is logged. The row's own name and block decide; the
 *  day label is only a fallback for rows with no block, so a mixed day like
 *  "Bike + Athleticism" doesn't turn its jumps and core work into rides.
 *  "Cardio" (any kind, logged by duration) defaults to time. */
export function inferFormat(name: string, group = '', dayLabel = ''): LogFormat {
	const own = `${name} ${group}`.toLowerCase();
	if (CLIMB.test(own)) return 'climb';
	if (CARDIO.test(own)) return 'time';
	if (RIDE.test(own)) return 'ride';
	if (!group) {
		const day = dayLabel.toLowerCase();
		if (CLIMB.test(day)) return 'climb';
		if (RIDE.test(day) && !/\+/.test(day)) return 'ride';
	}
	return 'strength';
}

/** Turn a day's authored rows into the planned-exercise list a session logs
 *  against. Week A/B dividers tag the exercises that follow (dropped as rows). */
export function buildPlanned(dayLabel: string, rows: SessionRow[]): PlannedExercise[] {
	let week: string | undefined;
	let block = ''; // a blank Block cell continues the block above it
	const planned: PlannedExercise[] = [];
	for (const r of rows) {
		if (!r.name) continue;
		const wm = r.name.match(WEEK_ROW);
		if (wm) {
			week = wm[1].toUpperCase();
			continue;
		}
		if (SESSION_ROW.test(r.name)) continue;
		if (r.group) block = r.group;
		planned.push({
			exercise_id: r.ref?.id ?? '',
			name: r.name,
			group: r.group || undefined,
			sets: r.sets || undefined,
			reps: r.reps || undefined,
			rest: r.rest || undefined,
			notes: r.notes || undefined,
			week,
			format: inferFormat(r.name, block, dayLabel)
		});
	}
	return planned;
}

/** Snapshot the day's prescription into a new local session and persist it. */
export async function startSession(programId: string, dayLabel: string, rows: SessionRow[]): Promise<string> {
	const session: LocalSession = {
		id: ulid(),
		date: today(),
		program_id: programId,
		day: dayLabel,
		started_at: new Date().toISOString(),
		planned: buildPlanned(dayLabel, rows),
		synced: 0
	};
	await putSession(session);
	return session.id;
}
