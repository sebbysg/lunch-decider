import { useEffect, useMemo, useState } from 'react';
import { Coffee, Info, Moon, Sun, UtensilsCrossed, X } from 'lucide-react';
import { SEED_PLACES } from './lib/seedPlaces';
import { applyCriteria, defaultCriteria, type Criteria, type WheelMode } from './lib/filters';
import { useNeaClosures, closureForPlace, isScheduleStale, sgToday } from './lib/neaClosures';
import Wheel from './components/Wheel';
import CriteriaSheet from './components/CriteriaSheet';
import ResultCard from './components/ResultCard';

export default function App() {
  const [criteria, setCriteria] = useState<Criteria>(defaultCriteria);
  const [mode, setMode] = useState<WheelMode>('lunch');
  const [result, setResult] = useState<typeof SEED_PLACES[number] | null>(null);
  const [spinning, setSpinning] = useState(false);
  const nea = useNeaClosures();
  const { closures, loading: closuresLoading, failed: closuresFailed } = nea;
  const scheduleStale = isScheduleStale(nea);
  const today = sgToday();

  const options = useMemo(
    () => applyCriteria(SEED_PLACES, criteria, mode).filter((p) => !closureForPlace(p, closures, today)),
    [criteria, mode, closures, today]
  );

  return (
    <div className="max-w-md mx-auto px-4 py-8 min-h-screen">
      <header className="mb-5">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <UtensilsCrossed className="w-6 h-6 text-brand-600 dark:text-brand-400" aria-hidden="true" /> Lunch Decider
          </h1>
          <div className="flex gap-2 shrink-0">
            <AboutButton />
            <ThemeToggle />
          </div>
        </div>
        <p className="text-stone-600 dark:text-stone-400 text-[15px] mt-1">
          {SEED_PLACES.length} researched places around NTU@one-north. Set the filters, spin, eat.
        </p>
      </header>

      <fieldset disabled={spinning} className="min-w-0 flex gap-1 bg-stone-200 dark:bg-stone-800 rounded-xl p-1 disabled:opacity-60">
        <legend className="sr-only">Wheel mode</legend>
        <button
          type="button"
          onClick={() => { setMode('lunch'); setResult(null); }}
          aria-pressed={mode === 'lunch'}
          className={mode === 'lunch' ? 'flex-1 min-h-[44px] rounded-lg bg-white dark:bg-stone-600 font-semibold flex items-center justify-center gap-2' : 'flex-1 min-h-[44px] rounded-lg text-stone-600 dark:text-stone-300 flex items-center justify-center gap-2'}
        >
          <UtensilsCrossed className="w-4 h-4" aria-hidden="true" /> Lunch
        </button>
        <button
          type="button"
          onClick={() => { setMode('coffee'); setResult(null); }}
          aria-pressed={mode === 'coffee'}
          className={mode === 'coffee' ? 'flex-1 min-h-[44px] rounded-lg bg-white dark:bg-stone-600 font-semibold flex items-center justify-center gap-2' : 'flex-1 min-h-[44px] rounded-lg text-stone-600 dark:text-stone-300 flex items-center justify-center gap-2'}
        >
          <Coffee className="w-4 h-4" aria-hidden="true" /> Coffee
        </button>
      </fieldset>

      <div className="mt-5">
        <Wheel
          options={options}
          onResult={setResult}
          onSpinningChange={setSpinning}
          blockedLabel={closuresLoading ? 'Checking hawker closures…' : undefined}
        />
      </div>

      {result && <ResultCard place={result} closures={closures} today={today} />}

      {closuresFailed && (
        <p className="text-sm text-amber-700 dark:text-amber-400 px-1 mt-3" role="status">
          Cleaning-schedule unavailable right now — a picked hawker centre may occasionally be closed.
        </p>
      )}

      {scheduleStale && (
        <p className="text-sm text-amber-700 dark:text-amber-400 px-1 mt-3" role="status">
          The cleaning schedule hasn't been refreshed recently — a picked hawker centre may be closed. Check before you go.
        </p>
      )}

      <CriteriaSheet criteria={criteria} disabled={spinning} onChange={(c) => { setCriteria(c); setResult(null); }} />

      <p className="text-xs text-stone-500 dark:text-stone-400 px-1 mt-6">
        Nothing is saved. Places researched from public listings around one-north; hours can change, check before you go.
        Hawker-centre cleaning closures from NEA via data.gov.sg.
      </p>
    </div>
  );
}

function AboutButton() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="About this app"
        aria-expanded={open}
        className="btn-secondary !min-h-[44px] !w-[44px] !px-0"
      >
        <Info className="w-5 h-5" aria-hidden="true" />
      </button>
      {open && (
        <div
          className="fixed inset-0 bg-black/40 flex items-end sm:items-center justify-center z-50"
          role="dialog"
          aria-modal="true"
          aria-label="About Lunch Decider"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="bg-white dark:bg-stone-900 w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl p-5 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-3">
              <h2 className="font-bold text-lg">About Lunch Decider</h2>
              <button
                onClick={() => setOpen(false)}
                className="btn-secondary !min-h-[44px] !w-[44px] !px-0"
                aria-label="Close"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-3 text-[15px] text-stone-700 dark:text-stone-300">
              <section>
                <h3 className="font-semibold text-stone-900 dark:text-stone-100">The wheels</h3>
                <p>
                  <strong>Lunch</strong> spins all the cooked-food places around NTU@one-north.
                  <strong> Coffee</strong> spins just the cafes and bakeries — because coffee places deserve their
                  own moment and shouldn't compete with laksa.
                </p>
              </section>
              <section>
                <h3 className="font-semibold text-stone-900 dark:text-stone-100">Filters</h3>
                <p>
                  One person sets the group's filters before spinning: halal-certified places only, vegetarian
                  options, budget (hawker prices), and how far everyone is willing to go — walk 10 minutes,
                  ride 20, or anywhere.
                </p>
              </section>
              <section>
                <h3 className="font-semibold text-stone-900 dark:text-stone-100">Cleaning closures</h3>
                <p>
                  Hawker centres closed for NEA cleaning are automatically left off the wheel on those days,
                  using the official schedule from data.gov.sg. If a picked hawker has a cleaning date coming
                  up, the result card shows it.
                </p>
              </section>
              <section>
                <h3 className="font-semibold text-stone-900 dark:text-stone-100">Privacy</h3>
                <p>
                  No sign-in, no accounts, nothing saved. Every visit starts fresh. Only the NEA cleaning
                  schedule is stored, and it's public data.
                </p>
              </section>
            </div>

            <p className="text-sm text-stone-500 dark:text-stone-400 mt-4 pt-3 border-t border-stone-200 dark:border-stone-700">
              Built by Sebby ·{' '}
              <a
                href="https://t.me/sebbysg"
                target="_blank"
                rel="noopener noreferrer"
                className="text-brand-700 dark:text-brand-300 underline"
              >
                @sebbysg on Telegram
              </a>
            </p>
          </div>
        </div>
      )}
    </>
  );
}

function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0a241a' : '#277a54');
    try {
      localStorage.setItem('theme', dark ? 'dark' : 'light');
    } catch {
      // storage unavailable (private mode) — theme just won't persist
    }
  }, [dark]);

  return (
    <button
      type="button"
      onClick={() => setDark((d) => !d)}
      aria-pressed={dark}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      className="btn-secondary !min-h-[44px] !w-[44px] !px-0 shrink-0"
    >
      {dark ? <Sun className="w-5 h-5" aria-hidden="true" /> : <Moon className="w-5 h-5" aria-hidden="true" />}
    </button>
  );
}
