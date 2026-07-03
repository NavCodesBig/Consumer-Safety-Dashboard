import { useEffect, useState } from 'react';
import type { DistrictConfig } from '../lib/district';
import { districtLabel } from '../lib/district';
import { fetchCensusProfile, type CensusProfile } from '../lib/fetchCensusProfile';
import { fetchMember, type Member } from '../lib/fetchMember';
import { fetchLegislation, type CongressAccess, type LegislationSummary } from '../lib/fetchLegislation';
import { useCongressKey } from '../lib/useCongressKey';
import { getBackendHealth } from '../lib/backend';
import { StatTile, VBarChart, ShareBars } from './charts';

const fmtInt = new Intl.NumberFormat('en-US');
const fmtUsd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

function SectionCard({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="bg-paper border border-line p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <h3 className="font-bold text-ink">{title}</h3>
        {note && <p className="font-data text-[11px] text-ink-soft">{note}</p>}
      </div>
      {children}
    </section>
  );
}

export function DistrictProfile({ config }: { config: DistrictConfig }) {
  const label = districtLabel(config);
  const { apiKey, setApiKey } = useCongressKey();

  const [census, setCensus] = useState<CensusProfile | null>(null);
  const [censusError, setCensusError] = useState<string | null>(null);
  const [member, setMember] = useState<Member | null | 'loading'>('loading');
  const [legislation, setLegislation] = useState<LegislationSummary | null>(null);
  const [legError, setLegError] = useState<string | null>(null);
  const [legLoading, setLegLoading] = useState(false);
  const [keyDraft, setKeyDraft] = useState(apiKey);
  // null while probing; true when the backend proxy holds the key
  const [serverHasKey, setServerHasKey] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    getBackendHealth().then((h) => {
      if (!cancelled) setServerHasKey(h.available && h.congressKey);
    });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setCensus(null);
    setCensusError(null);
    fetchCensusProfile(config)
      .then((p) => { if (!cancelled) setCensus(p); })
      .catch((e) => { if (!cancelled) setCensusError(e instanceof Error ? e.message : 'Failed to load census data'); });
    return () => { cancelled = true; };
  }, [config]);

  useEffect(() => {
    let cancelled = false;
    setMember('loading');
    fetchMember(config)
      .then((m) => { if (!cancelled) setMember(m); })
      .catch(() => { if (!cancelled) setMember(null); });
    return () => { cancelled = true; };
  }, [config]);

  const bioguideId = member !== 'loading' && member ? member.bioguideId : null;
  useEffect(() => {
    const access: CongressAccess | null =
      serverHasKey === true ? { mode: 'proxy' } : apiKey ? { mode: 'direct', apiKey } : null;
    if (!bioguideId || serverHasKey === null || !access) {
      setLegislation(null);
      setLegError(null);
      return;
    }
    let cancelled = false;
    setLegLoading(true);
    setLegError(null);
    fetchLegislation(bioguideId, access)
      .then((l) => { if (!cancelled) setLegislation(l); })
      .catch((e) => { if (!cancelled) setLegError(e instanceof Error ? e.message : 'Failed to load legislation'); })
      .finally(() => { if (!cancelled) setLegLoading(false); });
    return () => { cancelled = true; };
  }, [bioguideId, apiKey, serverHasKey]);

  return (
    <div className="space-y-4">
      {/* Representative */}
      <SectionCard title="Representative" note="Source: @unitedstates congress-legislators">
        {member === 'loading' && <p className="font-data text-sm text-ink-soft">Loading member data…</p>}
        {member === null && (
          <p className="text-sm text-ink-soft">
            No current member found for {label} (seat may be vacant).
          </p>
        )}
        {member !== 'loading' && member && (
          <div className="flex flex-wrap items-start gap-4">
            {member.photoUrl && (
              <img
                src={member.photoUrl}
                alt={`Official portrait of ${member.name}`}
                width={90}
                height={110}
                className="border border-line object-cover"
                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
              />
            )}
            <div className="text-sm space-y-1">
              <p className="font-display text-xl font-bold text-ink">{member.name}</p>
              <p className="text-ink-soft">
                {member.party} · {label} · serving since {member.servingSince} (term ends {member.termEnd})
              </p>
              {member.phone && <p className="font-data text-xs text-ink-soft">{member.phone}</p>}
              <p className="space-x-3">
                {member.website && (
                  <a href={member.website} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2 hover:text-primary-dark">
                    Official website ↗
                  </a>
                )}
                <a
                  href={`https://bioguide.congress.gov/search/bio/${member.bioguideId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline underline-offset-2 hover:text-primary-dark"
                >
                  Biographical directory ↗
                </a>
              </p>
            </div>
          </div>
        )}
      </SectionCard>

      {/* Census demographics */}
      <SectionCard
        title={`District demographics`}
        note={census ? `Source: U.S. Census Bureau, ${census.releaseName} (via Census Reporter)` : undefined}
      >
        {!census && !censusError && (
          <p className="font-data text-sm text-ink-soft">Loading census data…</p>
        )}
        {censusError && (
          <p className="text-sm text-ink-soft">
            Census data unavailable for {label}: {censusError}
          </p>
        )}
        {census && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-5">
              <StatTile label="Population" value={fmtInt.format(census.population)} />
              <StatTile label="Median household income" value={fmtUsd.format(census.medianIncome)} />
              <StatTile label="Median age" value={census.medianAge.toFixed(1)} />
              <StatTile
                label="Median home value"
                value={census.medianHomeValue !== null ? fmtUsd.format(census.medianHomeValue) : '—'}
              />
              <StatTile label="Unemployment" value={`${census.unemploymentRate.toFixed(1)}%`} note="civilian labor force" />
              <StatTile label="Bachelor's or higher" value={`${census.bachelorsRate.toFixed(1)}%`} note="age 25+" />
              <StatTile label="Below poverty line" value={`${census.povertyRate.toFixed(1)}%`} />
              <StatTile label="District" value={label} note={census.geoName} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="text-sm font-semibold text-ink mb-2">
                  Household income distribution <span className="font-normal text-ink-soft">(% of households)</span>
                </h4>
                <VBarChart
                  title="Household income distribution"
                  data={census.incomeDist.map((d) => ({ label: d.label, value: d.pct }))}
                  formatValue={(v) => `${v.toFixed(0)}%`}
                />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-ink mb-2">
                  Race and ethnicity <span className="font-normal text-ink-soft">(% of population)</span>
                </h4>
                <ShareBars data={census.raceComp.map((d) => ({ label: d.label, value: d.pct }))} />
              </div>
            </div>
          </>
        )}
      </SectionCard>

      {/* Legislation */}
      <SectionCard title="Sponsored legislation" note="Source: congress.gov API">
        {serverHasKey === false && !apiKey && (
          <div className="text-sm text-ink space-y-2 max-w-xl">
            <p>
              Bill sponsorship data comes from the official congress.gov API, which requires
              a free key.{' '}
              <a
                href="https://api.congress.gov/sign-up/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline underline-offset-2 hover:text-primary-dark"
              >
                Sign up for a key ↗
              </a>{' '}
              and paste it below. It is stored only in this browser and sent only to
              api.congress.gov.
            </p>
          </div>
        )}

        {serverHasKey === false && <form
          className="flex flex-wrap items-center gap-2 mt-2 mb-3"
          onSubmit={(e) => {
            e.preventDefault();
            setApiKey(keyDraft);
          }}
        >
          <label htmlFor="congress-key" className="sr-only">
            congress.gov API key
          </label>
          <input
            id="congress-key"
            type="password"
            value={keyDraft}
            onChange={(e) => setKeyDraft(e.target.value)}
            placeholder="congress.gov API key"
            autoComplete="off"
            className="text-sm px-3 py-2 border border-ink-soft bg-paper text-ink placeholder:text-ink-soft/70 w-72 max-w-full font-data"
          />
          <button
            type="submit"
            className="text-sm font-semibold px-4 py-2 bg-primary text-white hover:bg-primary-dark transition-colors"
          >
            {apiKey ? 'Update key' : 'Save key'}
          </button>
          {apiKey && (
            <button
              type="button"
              onClick={() => { setApiKey(''); setKeyDraft(''); }}
              className="text-sm text-primary underline underline-offset-2 hover:text-primary-dark"
            >
              Remove key
            </button>
          )}
        </form>}

        {legLoading && <p className="font-data text-sm text-ink-soft">Loading legislation…</p>}
        {legError && <p className="text-sm text-alert">{legError}</p>}

        {legislation && member !== 'loading' && member && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-5">
              <StatTile label="Bills & resolutions sponsored" value={fmtInt.format(legislation.totalSponsored)} note="career total" />
              <StatTile label="Cosponsored" value={fmtInt.format(legislation.totalCosponsored)} note="career total" />
              <StatTile
                label="Sponsored this year"
                value={fmtInt.format(legislation.byYear.find((y) => y.year === new Date().getFullYear())?.count ?? 0)}
              />
            </div>

            {legislation.byYear.length > 1 && (
              <div className="mb-5">
                <h4 className="text-sm font-semibold text-ink mb-2">
                  Bills introduced per year{' '}
                  <span className="font-normal text-ink-soft">(most recent {Math.min(250, legislation.totalSponsored)} shown)</span>
                </h4>
                <VBarChart
                  title="Bills introduced per year"
                  data={legislation.byYear.map((d) => ({ label: String(d.year), value: d.count }))}
                  formatValue={(v) => String(v)}
                />
              </div>
            )}

            <h4 className="text-sm font-semibold text-ink mb-2">Recently introduced</h4>
            <ul className="divide-y divide-line border border-line">
              {legislation.recent.map((bill) => (
                <li key={`${bill.congress}-${bill.type}-${bill.number}`} className="p-3 text-sm">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    {bill.webUrl ? (
                      <a href={bill.webUrl} target="_blank" rel="noopener noreferrer" className="font-data text-primary underline underline-offset-2 hover:text-primary-dark whitespace-nowrap">
                        {bill.type} {bill.number}
                      </a>
                    ) : (
                      <span className="font-data text-ink-soft whitespace-nowrap">{bill.type} {bill.number}</span>
                    )}
                    <span className="font-data text-xs text-ink-soft">introduced {bill.introducedDate}</span>
                    {bill.policyArea && (
                      <span className="font-data text-[11px] text-ink bg-canvas border border-line px-1.5 py-0.5">{bill.policyArea}</span>
                    )}
                  </div>
                  <p className="text-ink mt-1">{bill.title}</p>
                  {bill.latestAction && (
                    <p className="text-xs text-ink-soft mt-1">
                      Latest action{bill.latestActionDate ? ` (${bill.latestActionDate})` : ''}: {bill.latestAction}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </SectionCard>
    </div>
  );
}
