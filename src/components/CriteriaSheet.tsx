import { useId } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type { Criteria, DistanceFilter } from '../lib/filters';

const DISTANCES: { value: DistanceFilter; label: string }[] = [
  { value: 'walk10', label: 'Walk ≤ 10 min' },
  { value: 'ride20', label: 'Ride ≤ 20 min' },
  { value: 'any', label: 'Anywhere' },
];

export default function CriteriaSheet({
  criteria,
  onChange,
  disabled = false,
  rich = false,
}: {
  criteria: Criteria;
  onChange: (c: Criteria) => void;
  /** Locks every control, e.g. while the wheel is spinning. */
  disabled?: boolean;
  /** In "I'm rich" mode the budget filter doesn't apply. */
  rich?: boolean;
}) {
  return (
    <section className="card p-4 mt-5" aria-label="Filters">
      <h2 className="font-semibold flex items-center gap-2">
        <SlidersHorizontal className="w-4 h-4" aria-hidden="true" /> Filters
      </h2>
      <p className="text-sm text-stone-600 dark:text-stone-400 mt-1 mb-2">One person sets these for the group, then everyone watches the wheel.</p>
      <fieldset disabled={disabled} className="min-w-0 disabled:opacity-60">
        <ul className="divide-y divide-stone-100 dark:divide-stone-700">
          <Row
            label="Halal options only"
            hint="Certified places, food courts with certified stalls, and all hawker centres"
            checked={criteria.halal}
            onToggle={() => onChange({ ...criteria, halal: !criteria.halal })}
          />
          <Row
            label="Vegetarian options"
            hint="Only excludes places with no vegetarian food"
            checked={criteria.vegetarian}
            onToggle={() => onChange({ ...criteria, vegetarian: !criteria.vegetarian })}
          />
          <Row
            label="Budget-friendly"
            hint={rich ? "Money is no object — budget filter is off while you're rich" : 'Hawker, food-court and canteen prices'}
            checked={criteria.budget && !rich}
            disabled={rich}
            onToggle={() => onChange({ ...criteria, budget: !criteria.budget })}
          />
        </ul>
        <fieldset className="mt-3">
          <legend className="label">Distance</legend>
          <div className="flex gap-1 bg-stone-200 dark:bg-stone-800 rounded-xl p-1">
            {DISTANCES.map((d) => (
              <button
                key={d.value}
                type="button"
                onClick={() => onChange({ ...criteria, distance: d.value })}
                aria-pressed={criteria.distance === d.value}
                className={
                  criteria.distance === d.value
                    ? 'flex-1 min-h-[44px] rounded-lg bg-white dark:bg-stone-600 text-sm font-semibold'
                    : 'flex-1 min-h-[44px] rounded-lg text-sm text-stone-600 dark:text-stone-300'
                }
              >
                {d.label}
              </button>
            ))}
          </div>
        </fieldset>
      </fieldset>
    </section>
  );
}

function Row({
  label,
  hint,
  checked,
  onToggle,
  disabled = false,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onToggle: () => void;
  disabled?: boolean;
}) {
  const hintId = useId();
  return (
    <li className="flex items-center justify-between gap-3 py-1.5">
      <div>
        <p className="text-[15px] font-medium">{label}</p>
        <p id={hintId} className="text-sm text-stone-600 dark:text-stone-400">
          {hint}
        </p>
      </div>
      {/* 56×44 tap area around the visible 48×28 track. The hint is read out with the switch. */}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        aria-describedby={hintId}
        onClick={onToggle}
        disabled={disabled}
        className="relative shrink-0 w-14 h-11 flex items-center justify-center rounded-full disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <span
          aria-hidden="true"
          className={
            checked
              ? 'switch-track block w-12 h-7 rounded-full bg-brand-600 relative transition-colors'
              : 'switch-track block w-12 h-7 rounded-full bg-stone-300 dark:bg-stone-600 relative transition-colors'
          }
        >
          <span
            className={
              checked
                ? 'absolute top-0.5 left-6 w-6 h-6 rounded-full bg-white shadow transition-all'
                : 'absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow transition-all'
            }
          />
        </span>
      </button>
    </li>
  );
}
