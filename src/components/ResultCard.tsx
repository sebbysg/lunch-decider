import { MapPin } from 'lucide-react';
import type { SeedPlace } from '@/lib/seedPlaces';
import { hasHalalOption } from '@/lib/filters';
import { formatDateRange, nextCleaning, type NeaClosure } from '@/lib/neaClosures';

export default function ResultCard({
  place,
  closures,
  today,
  rich = false,
}: {
  place: SeedPlace;
  closures: NeaClosure[];
  today: string;
  rich?: boolean;
}) {
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place.name} ${place.address}`)}`;
  const cleaning = nextCleaning(place, closures, today);
  return (
    // Announced to screen readers by the page's always-present live region, not by this card.
    <div className="card p-5 border-2 border-brand-600 mt-5">
      <p className={rich ? 'text-sm font-semibold rich-title mb-1' : 'text-sm font-medium text-brand-700 dark:text-brand-300 mb-1'}>
        {rich ? "Today's indulgence" : "Today's pick"}
      </p>
      <h2 className="text-xl font-bold">{place.name}</h2>
      <p className="text-stone-600 dark:text-stone-400 text-[15px] mt-1">{[place.cuisine, place.zone].filter(Boolean).join(' · ')}</p>
      <div className="flex flex-wrap gap-1.5 mt-2">
        <span className="pill bg-stone-100 text-stone-700 dark:bg-stone-800 dark:text-stone-200">{'$'.repeat(place.priceBand)}</span>
        {place.halal === 'certified' && <span className="pill bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200">Halal-certified</span>}
        {place.halal === 'some_stalls_certified' && <span className="pill bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">Some halal-certified stalls</span>}
        {place.halal !== 'certified' && place.halal !== 'some_stalls_certified' && hasHalalOption(place) && (
          <span className="pill bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">Has halal stalls</span>
        )}
        {place.vegetarian === 'vegetarian_only' && <span className="pill bg-brand-100 text-brand-800 dark:bg-brand-900 dark:text-brand-200">Vegetarian only</span>}
        {place.vegetarian === 'has_vegetarian' && <span className="pill bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300">Has vegetarian</span>}
        {place.access === 'visitor_registration' && <span className="pill bg-amber-100 text-amber-900 dark:bg-amber-900 dark:text-amber-200">Register at entrance</span>}
        {place.access === 'unknown' && <span className="pill bg-amber-100 text-amber-900 dark:bg-amber-900 dark:text-amber-200">Check public access</span>}
      </div>
      {place.address && (
        <p className="text-sm text-stone-600 dark:text-stone-400 mt-2 flex items-start gap-1.5">
          <MapPin className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" /> {place.address}
        </p>
      )}
      {place.walkMin !== null && <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">About {place.walkMin} min walk</p>}
      {!place.openDays && <p className="text-sm text-amber-700 dark:text-amber-400 mt-1">Opening days not checked. Check before you go.</p>}
      {place.statusNote && <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">{place.statusNote}</p>}
      {cleaning && (
        <p className="text-sm text-amber-700 dark:text-amber-400 mt-1">
          NEA cleaning {cleaning.start_date === cleaning.end_date ? 'on' : 'from'} {formatDateRange(cleaning.start_date, cleaning.end_date)}
          {cleaning.remarks && cleaning.remarks.toLowerCase() !== 'nil' ? ` — ${cleaning.remarks}` : ''}
        </p>
      )}
      <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary w-full mt-4">
        Open in Google Maps
      </a>
      {place.reviewUrl && (
        <a href={place.reviewUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary w-full mt-2">
          Read the review on {new URL(place.reviewUrl).hostname.replace(/^www\./, '')}
        </a>
      )}
    </div>
  );
}
