import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Coffee, Gem, Info, Moon, RotateCw, Sparkles, Sun, Ticket, UtensilsCrossed, X } from 'lucide-react';
import { SEED_PLACES } from '@/lib/seedPlaces';
import { applyCriteria, defaultCriteria, type Criteria, type WheelMode } from '@/lib/filters';
import { useNeaClosures, closureForPlace, formatDateRange, isScheduleStale, nextCleaning, sgToday } from '@/lib/neaClosures';
import type { SeedPlace } from '@/lib/seedPlaces';
import { isOpenOn } from '@/lib/openDays';
import Wheel from '@/components/Wheel';
import CriteriaSheet from '@/components/CriteriaSheet';
import ResultCard from '@/components/ResultCard';
import BillCalculator from '@/components/BillCalculator';
import ScratchCard from '@/components/ScratchCard';
import Confetti from '@/components/Confetti';
import { readPickMethod, savePickMethod, type PickMethod } from '@/lib/pick';

export default function App() {
  const [criteria, setCriteria] = useState<Criteria>(defaultCriteria);
  const [mode, setMode] = useState<WheelMode>('lunch');
  const [result, setResult] = useState<typeof SEED_PLACES[number] | null>(null);
  const [spinning, setSpinning] = useState(false);
  // Wheel or scratch card: remembered on this phone (see lib/pick.ts).
  const [method, setMethod] = useState<PickMethod>(() => readPickMethod());
  const [announcement, setAnnouncement] = useState('');
  // Each reveal bumps this to fire a fresh confetti burst; 0 means none showing.
  const [confetti, setConfetti] = useState(0);
  const nea = useNeaClosures();
  const { closures, loading: closuresLoading, failed: closuresFailed } = nea;
  const scheduleStale = isScheduleStale(nea);
  const today = sgToday();
  const rich = mode === 'rich';
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));

  // Until someone taps the theme button, follow the phone's own light/dark setting, including
  // when it changes while the page is open. A tapped choice is saved and wins from then on.
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const follow = (e: MediaQueryListEvent) => {
      if (readSavedTheme() === null) setDark(e.matches);
    };
    media.addEventListener('change', follow);
    return () => media.removeEventListener('change', follow);
  }, []);

  function chooseTheme(next: boolean) {
    setDark(next);
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light');
    } catch {
      // storage unavailable (private mode): the choice just won't persist
    }
  }

  // "I'm rich" always uses the dark base, then layers gold on top; the saved theme stays the user's own choice.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', dark || rich);
    root.classList.toggle('rich', rich);
    const color = rich ? '#1a1405' : dark ? '#0a241a' : '#277a54';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
  }, [dark, rich]);

  // Screen readers announce changes to a live region that is already on the page, so the result is
  // spoken from this always-present region rather than from the result card, which appears on demand.
  // Clearing it first makes a repeat of the same place be announced again.
  function handleResult(place: SeedPlace) {
    setResult(place);
    setConfetti((c) => c + 1);
    const cleaning = nextCleaning(place, closures, today);
    const parts = [
      `${rich ? "Today's indulgence" : "Today's pick"}: ${place.name}.`,
      [place.cuisine, place.zone].filter(Boolean).join(', ') + '.',
      place.walkMin !== null ? `About ${place.walkMin} minutes' walk.` : '',
      place.openDays ? '' : 'Opening days not checked.',
      cleaning ? `NEA cleaning ${cleaning.start_date === cleaning.end_date ? 'on' : 'from'} ${formatDateRange(cleaning.start_date, cleaning.end_date)}.` : '',
    ];
    setAnnouncement('');
    window.setTimeout(() => setAnnouncement(parts.filter(Boolean).join(' ')), 100);
  }

  function chooseMethod(m: PickMethod) {
    setMethod(m);
    savePickMethod(m);
    setResult(null);
  }

  function chooseMode(m: WheelMode) {
    setMode(m);
    setResult(null);
  }

  const matching = useMemo(() => applyCriteria(SEED_PLACES, criteria, mode), [criteria, mode]);
  const options = useMemo(
    () => matching.filter((p) => isOpenOn(p, today) && !closureForPlace(p, closures, today)),
    [matching, closures, today]
  );
  const closedToday = matching.length - options.length;

  return (
    <div className="max-w-md mx-auto px-4 py-8 min-h-screen relative">
      {rich && <RichSparkles />}
      {confetti > 0 && <Confetti key={confetti} rich={rich} onDone={() => setConfetti(0)} />}
      <header className="mb-5">
        <div className="flex items-start justify-between gap-2">
          <h1 className="text-xl min-[400px]:text-2xl font-bold flex items-center gap-1.5 min-w-0">
            {rich ? (
              <Gem className="w-6 h-6 rich-icon" aria-hidden="true" />
            ) : (
              <UtensilsCrossed className="w-6 h-6 text-brand-600 dark:text-brand-400" aria-hidden="true" />
            )}{' '}
            <span className={rich ? 'rich-title' : undefined}>Lunch Decider</span>
          </h1>
          <div className="flex gap-1.5 shrink-0">
            <AboutButton />
            <BillCalculator />
            <ThemeToggle dark={dark} onToggle={() => chooseTheme(!dark)} locked={rich} />
          </div>
        </div>
        <p className="text-stone-600 dark:text-stone-400 text-[15px] mt-1">
          {rich
            ? 'Money is no object. Only restaurants on this wheel — no hawkers, no food courts.'
            : `${SEED_PLACES.length} researched places around NTU@one-north. Set the filters, spin, eat.`}
        </p>
      </header>

      <fieldset disabled={spinning} className="mode-group min-w-0 flex gap-1 bg-stone-200 dark:bg-stone-800 rounded-xl p-1 disabled:opacity-60">
        <legend className="sr-only">Mode</legend>
        <ModeButton active={mode === 'lunch'} onClick={() => chooseMode('lunch')} icon={<UtensilsCrossed className="w-4 h-4" aria-hidden="true" />}>
          Lunch
        </ModeButton>
        <ModeButton active={mode === 'coffee'} onClick={() => chooseMode('coffee')} icon={<Coffee className="w-4 h-4" aria-hidden="true" />}>
          Coffee
        </ModeButton>
        <ModeButton active={rich} onClick={() => chooseMode('rich')} icon={<Gem className="w-4 h-4" aria-hidden="true" />} className="rich-mode-button">
          I'm rich
        </ModeButton>
      </fieldset>

      <fieldset disabled={spinning} className="mode-group min-w-0 flex gap-1 bg-stone-200 dark:bg-stone-800 rounded-xl p-1 mt-2 disabled:opacity-60">
        <legend className="sr-only">Pick by</legend>
        <ModeButton active={method === 'wheel'} onClick={() => chooseMethod('wheel')} icon={<RotateCw className="w-4 h-4" aria-hidden="true" />}>
          Spin a wheel
        </ModeButton>
        <ModeButton active={method === 'card'} onClick={() => chooseMethod('card')} icon={<Ticket className="w-4 h-4" aria-hidden="true" />}>
          Scratch a card
        </ModeButton>
      </fieldset>

      <div className="mt-5">
        {method === 'wheel' ? (
          <Wheel
            options={options}
            onResult={handleResult}
            onSpinningChange={setSpinning}
            blockedLabel={closuresLoading ? 'Checking hawker closures…' : undefined}
            rich={rich}
            picked={result}
          />
        ) : (
          <ScratchCard
            options={options}
            onResult={handleResult}
            onDeal={() => setResult(null)}
            blockedLabel={closuresLoading ? 'Checking hawker closures…' : undefined}
            rich={rich}
          />
        )}
      </div>

      {closedToday > 0 && !closuresLoading && (
        <p className="text-sm text-center text-stone-600 dark:text-stone-400 mt-3">
          {closedToday === 1 ? '1 place is' : `${closedToday} places are`} left out because {closedToday === 1 ? "it's" : "they're"} closed today.
        </p>
      )}

      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>

      {result && <ResultCard place={result} closures={closures} today={today} rich={rich} />}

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

      <CriteriaSheet criteria={criteria} disabled={spinning} rich={rich} onChange={(c) => { setCriteria(c); setResult(null); }} />

      <p className="text-xs text-stone-500 dark:text-stone-400 px-1 mt-6">
        Nothing is saved. Places researched from public listings around one-north; hours can change, check before you go.
        Hawker-centre cleaning closures from NEA via data.gov.sg.
      </p>
    </div>
  );
}

function AboutButton() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const close = () => dialogRef.current?.close();

  // Native <dialog> with showModal(): focus moves inside, Tab stays inside, Escape closes,
  // and focus returns to the About button afterwards.
  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        aria-label="About this app"
        aria-haspopup="dialog"
        className="btn-secondary !min-h-[44px] !w-[44px] !px-0"
      >
        <Info className="w-5 h-5" aria-hidden="true" />
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby="about-title"
        className="card w-[calc(100%-2rem)] max-w-md p-5 max-h-[90vh] overflow-y-auto text-stone-900 dark:text-stone-100 backdrop:bg-black/50"
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <div className="flex justify-between items-center mb-3">
          <h2 id="about-title" className="font-bold text-lg">About Lunch Decider</h2>
          <button type="button" onClick={close} className="btn-secondary !min-h-[44px] !w-[44px] !px-0" aria-label="Close">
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
              <strong> I'm rich</strong> spins only restaurants, turns off the budget filter, and dresses the
              page in gold and diamonds.
            </p>
          </section>
          <section>
            <h3 className="font-semibold text-stone-900 dark:text-stone-100">Wheel or scratch card</h3>
            <p>
              Pick by spinning the wheel or scratching a card. Both choose fairly from the same places; the card
              just keeps you guessing until you scratch off the panel (or press Reveal). Changing a filter deals a
              fresh card. Your phone remembers which one you used last.
            </p>
          </section>
          <section>
            <h3 className="font-semibold text-stone-900 dark:text-stone-100">Filters</h3>
            <p>
              One person sets the group's filters before spinning: halal options (certified places, food courts with
              certified stalls, and all hawker centres), vegetarian options, budget (hawker, food-court and canteen
              prices), and how far everyone is willing to go — walk 10 minutes, ride 20, or anywhere.
            </p>
          </section>
          <section>
            <h3 className="font-semibold text-stone-900 dark:text-stone-100">Price calculator</h3>
            <p>
              The calculator button works out what a restaurant meal really costs: 10% service charge, then 9% GST
              on the price plus service charge. If the menu has no “++” or “subject to service charge and GST”
              note, untick service charge: GST is then already in the price, so it's unticked too.
            </p>
          </section>
          <section>
            <h3 className="font-semibold text-stone-900 dark:text-stone-100">Closed days</h3>
            <p>
              Places known to be closed on today's weekday are left out. If nobody has checked a place's opening
              days, it stays in and the result card says so. Public holidays aren't covered.
            </p>
            <p className="mt-2">
              Hawker centres closed for NEA cleaning are automatically left off the wheel on those days,
              using the official schedule from data.gov.sg. If a picked hawker has a cleaning date coming
              up, the result card shows it.
            </p>
          </section>
          <section>
            <h3 className="font-semibold text-stone-900 dark:text-stone-100">Privacy</h3>
            <p>
              No sign-in, no accounts, nothing about you is collected. Your phone remembers only two settings:
              light or dark theme (once you tap it) and wheel or scratch card. The NEA cleaning schedule is
              public data.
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
      </dialog>
    </>
  );
}

function ModeButton({
  active,
  onClick,
  icon,
  children,
  className = '',
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const base = 'flex-1 min-h-[44px] rounded-lg flex items-center justify-center gap-1.5 text-[15px]';
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`${base} ${active ? 'bg-white dark:bg-stone-600 font-semibold' : 'text-stone-600 dark:text-stone-300'} ${className}`}
    >
      {icon} {children}
    </button>
  );
}

/** Decorative floating diamonds and sparkles for "I'm rich" mode. Hidden from screen readers. */
function RichSparkles() {
  const spots = [
    // Kept in the side gutters and below the header so they never sit on text.
    { top: '22%', left: '1%', size: 'w-5 h-5', delay: '0s', Icon: Gem },
    { top: '26%', left: '92%', size: 'w-4 h-4', delay: '0.8s', Icon: Sparkles },
    { top: '44%', left: '0.5%', size: 'w-4 h-4', delay: '1.6s', Icon: Sparkles },
    { top: '58%', left: '93%', size: 'w-5 h-5', delay: '0.4s', Icon: Gem },
    { top: '76%', left: '1%', size: 'w-5 h-5', delay: '1.2s', Icon: Gem },
    { top: '90%', left: '92%', size: 'w-4 h-4', delay: '2s', Icon: Sparkles },
  ];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {spots.map(({ top, left, size, delay, Icon }, i) => (
        <Icon key={i} className={`rich-sparkle absolute ${size}`} style={{ top, left, animationDelay: delay }} />
      ))}
    </div>
  );
}

function readSavedTheme(): 'dark' | 'light' | null {
  try {
    const v = localStorage.getItem('theme');
    return v === 'dark' || v === 'light' ? v : null;
  } catch {
    return null;
  }
}

function ThemeToggle({ dark, onToggle, locked }: { dark: boolean; onToggle: () => void; locked: boolean }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={locked}
      aria-pressed={dark}
      aria-label={locked ? "Theme is gold while you're rich" : dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={locked ? "Theme is gold while you're rich" : undefined}
      className="btn-secondary !min-h-[44px] !w-[44px] !px-0 shrink-0"
    >
      {dark ? <Sun className="w-5 h-5" aria-hidden="true" /> : <Moon className="w-5 h-5" aria-hidden="true" />}
    </button>
  );
}
