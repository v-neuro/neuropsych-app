import { useEffect, useRef, useState } from "react";
import { CDR_CRITERIA, CDR_SEVERITY } from "../lib/cdr-criteria";
import { CDR_COPYRIGHT, CDR_DOMAINS } from "../lib/cdr-scoring";
import { Button } from "./ui";

export function CdrCriteriaDialog({ initialDomain, onClose, onRate, selectedValue }) {
  const [key, setKey] = useState(initialDomain?.key || CDR_DOMAINS[0].key);
  const domain = CDR_DOMAINS.find(item => item.key === key);
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={ref} aria-labelledby="cdr-guide-title" onCancel={event => { event.preventDefault(); onClose(); }}
      className="fixed inset-0 m-auto max-h-[90vh] w-[min(38rem,94vw)] overflow-y-auto overscroll-contain rounded-2xl border border-indigo-100 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-black/40">
      <div className="sticky top-0 flex items-center justify-between gap-3 border-b border-indigo-100 bg-white px-4 py-3">
        <h2 id="cdr-guide-title" className="text-lg font-semibold">CDR-Bewertungskriterien</h2>
        <Button size="sm" onClick={onClose}>Schließen</Button>
      </div>
      <div className="space-y-3 p-4">
        <p className="text-sm text-slate-700">Bewertet wird der Rückgang gegenüber dem früher üblichen Leistungsniveau. Berücksichtigen Sie nur Veränderungen, die auf kognitive Einbußen zurückgehen.</p>
        {initialDomain ? <h3 className="font-semibold">{domain.label}</h3> :
          <label className="block text-sm font-medium">CDR-Bereich
            <select className="mt-1 block w-full rounded-xl border border-indigo-100 bg-white p-2" value={key} onChange={event => setKey(event.target.value)}>
              {CDR_DOMAINS.map(item => <option key={item.key} value={item.key}>{item.label}</option>)}
            </select>
          </label>}
        {onRate && <p className="text-sm text-slate-600">Kriterium antippen, um den Wert zu übernehmen.</p>}
        <ul className="space-y-2">
          {domain.values.map(value => {
            const content = <>
              <span className="block font-semibold">{value.toLocaleString("de-DE")} · {CDR_SEVERITY[value]}</span>
              <span className="mt-1 block font-normal">{CDR_CRITERIA[key][value]}</span>
            </>;
            return <li key={value}>{onRate
              ? <Button className="block w-full text-left" variant={value === selectedValue ? "subtle" : "secondary"}
                  aria-pressed={value === selectedValue} onClick={() => { onRate(key, value); onClose(); }}>
                  <span className="block w-full">{content}</span>
                </Button>
              : <div className="rounded-xl border border-indigo-100 p-3 text-sm">{content}</div>}
            </li>;
          })}
        </ul>
        <p className="text-xs text-slate-600">Deutsche Arbeitsübersetzung der CDR™ Scoring Table. {CDR_COPYRIGHT}</p>
      </div>
    </dialog>
  );
}

export function CeradCdrHelp() {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex justify-end">
      <Button size="sm" variant="subtle" aria-haspopup="dialog" onClick={() => setOpen(true)}>CDR-Kriterien nachschlagen</Button>
      {open && <CdrCriteriaDialog onClose={() => setOpen(false)} />}
    </div>
  );
}
