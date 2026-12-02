import type { SeedPlace } from '@/lib/seedPlaces';

/**
 * Collapsible, alphabetical list of the places currently in play. Lets everyone (including
 * screen-reader users) see every option, whether the wheel shows labels or a card hides them.
 */
export default function PlacesList({ options, verb = 'Show' }: { options: SeedPlace[]; verb?: 'Show' | 'List' }) {
  const n = options.length;
  if (n === 0) return null;
  const sorted = [...options].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <details className="wheel-list mt-3 text-[15px]">
      <summary className="cursor-pointer min-h-[44px] flex items-center justify-center gap-1 text-stone-700 dark:text-stone-300 underline underline-offset-4">
        {`${verb} the ${n === 1 ? 'place' : `${n} places`} in play`}
      </summary>
      <ul className="card mt-2 p-3 max-h-72 overflow-y-auto divide-y divide-stone-100 dark:divide-stone-700">
        {sorted.map((p) => (
          <li key={p.csvId} className="py-1.5">
            <span className="font-medium">{p.name}</span>
            {p.cuisine && <span className="text-stone-600 dark:text-stone-400"> · {p.cuisine}</span>}
          </li>
        ))}
      </ul>
    </details>
  );
}
