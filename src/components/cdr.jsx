import { useState } from "react";
import { AbortButton } from "./abort-button";
import { CdrCriteriaDialog } from "./cdr-criteria";
import { Button, Card, Header, SectionTitle } from "./ui";
import { CDR_DOMAINS, CDR_TITLE, CDR_COPYRIGHT, getCdrAssessment } from "../lib/cdr-scoring";

export function CdrScreen({ data, aborted, onRate, onDone, onAbort, onResume }) {
  const [guideDomain, setGuideDomain] = useState(null);
  const result = getCdrAssessment(data);
  return (
    <section className="py-6" aria-label={CDR_TITLE}>
      <Header title={CDR_TITLE} subtitle="Klinische Einschätzung der sechs Bereiche" />
      <div className="mb-3">
        {aborted ? <Card>
          <p className="mb-2 text-sm">Bewertung abgebrochen · {aborted.reason} {aborted.note}</p>
          <Button size="sm" onClick={onResume}>Bewertung fortsetzen</Button>
        </Card> : <AbortButton onAbort={onAbort} />}
      </div>
      <Card>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <SectionTitle>Einzelbewertungen</SectionTitle>
          <span className="text-sm text-zinc-600" role="status">{result.count} von 6 Bereichen bewertet</span>
        </div>
        {CDR_DOMAINS.map(({ key, label, values }, index) => (
          <div key={key} className="grid items-center gap-2 border-t border-indigo-100 py-2 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-2 sm:pr-2">
              <span className="text-sm font-medium">{label}</span>
              <Button size="sm" variant="subtle" aria-label={`Kriterien für ${label}`} aria-haspopup="dialog"
                onClick={() => setGuideDomain(CDR_DOMAINS[index])}>Kriterien</Button>
            </div>
            <div role="group" aria-label={label} className="grid grid-cols-5 gap-1.5">
              {values.map(value => {
                const selected = result.values[index] === value;
                return <Button key={value} aria-pressed={selected} disabled={!!aborted || !!result.errors.version}
                  variant={selected ? "primary" : "secondary"}
                  className={key === "personal_care" && value === 1 ? "col-start-3 min-h-11" : "min-h-11"}
                  onClick={() => onRate(key, selected ? null : value)}>{value.toLocaleString("de-DE")}</Button>;
              })}
            </div>
          </div>
        ))}
        <p className="mt-2 text-xs text-zinc-600">Erneutes Antippen hebt die Auswahl auf.</p>
      </Card>
      {guideDomain && <CdrCriteriaDialog initialDomain={guideDomain} selectedValue={data?.ratings?.[guideDomain.key]}
        onRate={aborted || result.errors.version ? undefined : onRate} onClose={() => setGuideDomain(null)} />}
      {Object.keys(result.errors).length > 0 && <p role="alert" className="mt-3 text-sm text-rose-800">{Object.values(result.errors).join(" ")}</p>}
      {result.complete && <Card className="mt-3">
        <dl className="grid grid-cols-2 gap-3" aria-label="CDR-Ergebnisse" aria-live="polite">
          <div><dt className="text-sm font-medium">Global CDR</dt><dd className="text-2xl font-semibold tabular-nums">{result.global.toLocaleString("de-DE")}</dd></div>
          <div><dt className="text-sm font-medium">CDR Sum of Boxes</dt><dd className="text-2xl font-semibold tabular-nums">{result.sum.toLocaleString("de-DE")} <span className="text-sm font-normal">/ 18</span></dd></div>
        </dl>
      </Card>}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <small className="text-xs text-zinc-600">{CDR_COPYRIGHT}</small>
        <Button variant="primary" disabled={!result.complete || !!aborted} onClick={onDone}>Fertig</Button>
      </div>
    </section>
  );
}
