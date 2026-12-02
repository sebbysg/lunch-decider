import { useId, useRef, useState } from 'react';
import { Calculator, X } from 'lucide-react';
import { computeBill, formatSgd, parsePriceToCents } from '../lib/bill';

/**
 * Header button that opens a small "what will I actually pay?" calculator.
 * Uses the native <dialog> with showModal(), which moves focus in, keeps Tab inside,
 * closes on Escape and returns focus to this button on close.
 */
export default function BillCalculator() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [price, setPrice] = useState('');
  const [serviceCharge, setServiceCharge] = useState(true);
  const [gst, setGst] = useState(true);
  const ids = useId();

  const cents = price.trim() === '' ? null : parsePriceToCents(price);
  const invalid = price.trim() !== '' && cents === null;
  const bill = cents === null ? null : computeBill(cents, { serviceCharge, gst });

  function open() {
    dialogRef.current?.showModal();
    inputRef.current?.focus();
  }

  function close() {
    dialogRef.current?.close();
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-label="Price calculator: add service charge and GST"
        title="Price calculator"
        className="btn-secondary !min-h-[44px] !w-[44px] !px-0 shrink-0"
      >
        <Calculator className="w-5 h-5" aria-hidden="true" />
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={`${ids}-title`}
        className="card w-[calc(100%-2rem)] max-w-sm p-5 text-stone-900 dark:text-stone-100 backdrop:bg-black/50"
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <div className="flex justify-between items-center mb-3">
          <h2 id={`${ids}-title`} className="font-bold text-lg">
            What will I pay?
          </h2>
          <button type="button" onClick={close} aria-label="Close" className="btn-secondary !min-h-[44px] !w-[44px] !px-0">
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <label htmlFor={`${ids}-price`} className="label">
          Menu price (S$)
        </label>
        <input
          ref={inputRef}
          id={`${ids}-price`}
          className="input"
          inputMode="decimal"
          autoComplete="off"
          placeholder="e.g. 18.90"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          aria-invalid={invalid}
          aria-describedby={invalid ? `${ids}-error` : undefined}
        />
        {invalid && (
          <p id={`${ids}-error`} className="text-sm text-red-700 dark:text-red-400 mt-1">
            Enter an amount like 18.90
          </p>
        )}

        <div className="flex flex-col gap-1 mt-3">
          <Check
            label="Service charge (10%)"
            checked={serviceCharge}
            onChange={(on) => {
              setServiceCharge(on);
              // No service charge means the menu price already includes any GST, so don't add it again.
              // Ticking service charge back on restores GST too. Either box can still be changed by hand.
              setGst(on);
            }}
          />
          <Check label="GST (9%)" checked={gst} onChange={setGst} />
        </div>
        {!serviceCharge && (
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-1" role="note">
            Without service charge, menu prices already include any GST.
          </p>
        )}

        <output htmlFor={`${ids}-price`} aria-live="polite" className="block mt-4">
          {bill ? (
            <dl className="text-[15px] divide-y divide-stone-200 dark:divide-stone-700">
              <Line label="Menu price" value={formatSgd(bill.priceCents)} />
              {serviceCharge && <Line label="Service charge (10%)" value={formatSgd(bill.serviceChargeCents)} />}
              {gst && <Line label={serviceCharge ? 'GST (9% of price + service charge)' : 'GST (9%)'} value={formatSgd(bill.gstCents)} />}
              <Line label="You pay" value={formatSgd(bill.totalCents)} strong />
            </dl>
          ) : (
            <p className="text-sm text-stone-600 dark:text-stone-400">Type a price to see the total.</p>
          )}
        </output>

        <p className="text-xs text-stone-500 dark:text-stone-400 mt-3">
          Look for “++” or “subject to service charge and GST” on the menu. No such note means the price shown is what you
          pay. GST is charged on the service charge too, so both together add 19.9%.
        </p>
      </dialog>
    </>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-3 min-h-[44px] cursor-pointer">
      <input
        type="checkbox"
        className="w-5 h-5 accent-brand-600"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="text-[15px]">{label}</span>
    </label>
  );
}

function Line({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 py-1.5 ${strong ? 'font-bold text-lg' : ''}`}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
