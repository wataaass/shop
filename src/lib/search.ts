import type { Offer, SearchResponse, Source, SourceStatus } from "./types";
import { buildRakutenUrl, parseRakuten, type RakutenConfig } from "./providers/rakuten";
import { buildYahooUrl, parseYahoo } from "./providers/yahoo";
import { mockOffers } from "./providers/mock";

export interface SearchConfig {
  rakuten?: RakutenConfig;
  yahooAppId?: string;
}

type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

export function configFromEnv(env: Record<string, string | undefined> = process.env): SearchConfig {
  const { RAKUTEN_APPLICATION_ID, RAKUTEN_ACCESS_KEY, RAKUTEN_REFERER, YAHOO_APP_ID } = env;
  return {
    rakuten:
      RAKUTEN_APPLICATION_ID && RAKUTEN_ACCESS_KEY
        ? {
            applicationId: RAKUTEN_APPLICATION_ID,
            accessKey: RAKUTEN_ACCESS_KEY,
            referer: RAKUTEN_REFERER ?? "http://localhost:3000/",
          }
        : undefined,
    yahooAppId: YAHOO_APP_ID || undefined,
  };
}

/** 安い順。同じ値段なら送料無料を先に */
export function sortOffers(offers: Offer[]): Offer[] {
  const rank = { free: 0, unknown: 1, extra: 2 } as const;
  return [...offers].sort((a, b) => a.price - b.price || rank[a.shipping] - rank[b.shipping]);
}

async function fetchJson(fetcher: Fetcher, url: string, init?: RequestInit): Promise<unknown> {
  const res = await fetcher(url, { ...init, signal: AbortSignal.timeout(8000) });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status} ${body.slice(0, 120)}`);
  }
  return res.json();
}

export async function searchAll(
  query: string,
  config: SearchConfig,
  fetcher: Fetcher = fetch,
): Promise<SearchResponse> {
  const tasks: { source: Source; run: () => Promise<Offer[]> }[] = [];
  if (config.rakuten) {
    const rakuten = config.rakuten;
    tasks.push({
      source: "rakuten",
      run: async () =>
        parseRakuten(
          await fetchJson(fetcher, buildRakutenUrl(query, rakuten), {
            headers: { Referer: rakuten.referer, Origin: new URL(rakuten.referer).origin },
          }),
        ),
    });
  }
  if (config.yahooAppId) {
    const appId = config.yahooAppId;
    tasks.push({
      source: "yahoo",
      run: async () => parseYahoo(await fetchJson(fetcher, buildYahooUrl(query, appId))),
    });
  }

  if (tasks.length === 0) {
    const offers = mockOffers(query);
    return {
      query,
      offers: sortOffers(offers),
      sources: [{ source: "mock", ok: true, count: offers.length }],
      usingMock: true,
    };
  }

  const results = await Promise.allSettled(tasks.map((t) => t.run()));
  const sources: SourceStatus[] = results.map((r, i) =>
    r.status === "fulfilled"
      ? { source: tasks[i].source, ok: true, count: r.value.length }
      : {
          source: tasks[i].source,
          ok: false,
          count: 0,
          message: r.reason instanceof Error ? r.reason.message : String(r.reason),
        },
  );
  const offers = results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  return { query, offers: sortOffers(offers), sources, usingMock: false };
}
