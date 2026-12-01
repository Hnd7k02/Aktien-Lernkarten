/**
 * KI-Kette (MASTER_PROMPT «Modi»): 13 stations from chip design to robotics and the investors,
 * the companies of the selection as chips, biggest first. A filled chip marks the main role
 * (first station of a company), an outlined one a further role. Tapping opens the card.
 */
import { META, sizeUsdBn } from '@/lib/data';
import type { Company } from '@/lib/data/types';
import { fmtBn } from '@/lib/format';

interface Props {
  pool: readonly Company[];
  onOpen: (id: string) => void;
}

export default function Chain({ pool, onOpen }: Props) {
  const inChain = pool.filter((c) => c.ai !== null);
  return (
    <section class="mode chain" aria-labelledby="chain-title">
      <h2 class="mode-q" id="chain-title">
        Die KI-Kette
      </h2>
      <p class="mode-lead">
        Vom Chipdesign bis zur Robotik: wer wo sitzt. {inChain.length} Firmen der Auswahl; voll =
        Hauptrolle, Umriss = weitere Rolle. Tippe auf eine Firma für ihre Karte.
      </p>
      <ol class="stations">
        {META.aiChain.map((s, i) => {
          const list = inChain
            .filter((c) => c.ai!.stations.includes(s.id))
            .sort((a, b) => (sizeUsdBn(b) ?? 0) - (sizeUsdBn(a) ?? 0));
          return (
            <li class="station" key={s.id}>
              <span class="station-no" aria-hidden="true">
                {i + 1}
              </span>
              <div class="station-body">
                <h3 class="station-title">
                  {s.title}
                  <small>{list.length === 1 ? '1 Firma' : `${list.length} Firmen`}</small>
                </h3>
                <p class="station-text">{s.description}</p>
                {list.length > 0 ? (
                  <ul class="station-chips">
                    {list.map((c) => {
                      const v = sizeUsdBn(c);
                      const main = c.ai!.stations[0] === s.id;
                      return (
                        <li key={c.id}>
                          <button
                            type="button"
                            class={`co-chip${main ? ' is-main' : ''}`}
                            data-deck={c.deck}
                            onClick={() => onOpen(c.id)}
                          >
                            {c.name}
                            {v !== null && <small>{fmtBn(v)}</small>}
                            <span class="sr-only">
                              {main ? ' (Hauptrolle)' : ' (weitere Rolle)'}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p class="station-empty">Keine Firma in dieser Auswahl.</p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
