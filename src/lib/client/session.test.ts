import { describe, it, expect } from 'vitest';
import { inferFormat, buildPlanned } from './session';
import type { SessionRow } from '$lib/content/types';

const row = (name: string, group = ''): SessionRow => ({ name, group }) as SessionRow;

describe('inferFormat', () => {
	it('keeps a mixed bike + athleticism day on weights, apart from the ride', () => {
		const planned = buildPlanned('Bike + Athleticism', [
			row('Bike', 'Ride'),
			row('Ankle Work', 'Warm-up'),
			row('Open knee drives'),
			row('Broad jumps', 'Explosive'),
			row('GHD situps', 'Core')
		]);
		expect(planned.map((p) => p.format)).toEqual(['ride', 'strength', 'strength', 'strength', 'strength']);
	});

	it('defaults cardio of any kind to time, including a picked run or bike', () => {
		expect(inferFormat('Cardio choice', 'Cardio')).toBe('time');
		expect(inferFormat('Easy run', 'Cardio')).toBe('time');
		expect(inferFormat('Bike', 'Cardio')).toBe('time');
		const planned = buildPlanned('Cardio', [row('Cardio choice', 'Cardio'), row('Strides')]);
		expect(planned.map((p) => p.format)).toEqual(['time', 'time']);
	});

	it('still falls back to a pure endurance day label for blockless rows', () => {
		expect(inferFormat('Easy', '', 'Zone 2')).toBe('ride');
		expect(inferFormat('Lunges', '', 'Bike + Legs')).toBe('strength');
	});
});
