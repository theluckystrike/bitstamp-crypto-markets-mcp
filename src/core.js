export const REPO = 'bitstamp-crypto-markets-mcp';
export const BASE_URL = 'https://www.bitstamp.net/api/v2';
export const BUNDLE_URL = `https://mcp.zovo.one/buy/bundle?src=worker.${REPO}`;
export const CHECK_URL = 'https://www.mcpstamp.com/check/';
export const SERVICES_URL = 'https://www.mcpstamp.com/services/#audit';
export const FREE_SERVERS_URL = 'https://www.mcpstamp.com/free-servers/';

export class InputError extends Error {
  constructor(msg) {
    super(msg);
    this.name = 'InputError';
  }
}

function normalizePair(pair) {
  const clean = String(pair || '').trim().toLowerCase().replace(/[-/_\s]/g, '');
  if (!/^[a-z0-9]{4,14}$/.test(clean)) {
    throw new InputError(`Invalid Bitstamp pair "${pair}". Use a pair such as "btcusd", "ethusd", "btceur", or "solusd".`);
  }
  return clean;
}

export async function getBitstampTicker(fetchText, { pair }) {
  const p = normalizePair(pair);
  const raw = await fetchText(`${BASE_URL}/ticker/${encodeURIComponent(p)}/`, { cacheTtl: 30 });
  const t = JSON.parse(raw);
  const bid = Number(t.bid);
  const ask = Number(t.ask);
  const last = Number(t.last);
  const spread = Number.isFinite(ask) && Number.isFinite(bid) ? Number((ask - bid).toFixed(6)) : null;
  const spreadBps = spread !== null && bid > 0 ? Number(((spread / bid) * 10000).toFixed(2)) : null;
  const ts = Number(t.timestamp);

  return {
    summary: `Bitstamp ${p.toUpperCase()}: last ${last}, bid ${bid}, ask ${ask}, 24h change ${t.percent_change ?? 'n/a'}%, volume ${Number(t.volume)}.`,
    pair: p,
    timestamp: ts,
    iso_time: Number.isFinite(ts) ? new Date(ts * 1000).toISOString() : null,
    last,
    bid,
    ask,
    spread,
    spread_bps: spreadBps,
    open: Number(t.open),
    open_24: t.open_24 !== undefined ? Number(t.open_24) : null,
    high: Number(t.high),
    low: Number(t.low),
    vwap: Number(t.vwap),
    volume: Number(t.volume),
    percent_change_24h: t.percent_change !== undefined ? Number(t.percent_change) : null,
  };
}

export async function getBitstampOhlc(fetchText, { pair, step = 3600, limit = 12 }) {
  const p = normalizePair(pair);
  const allowedSteps = [60, 180, 300, 900, 1800, 3600, 7200, 14400, 21600, 43200, 86400, 259200];
  const s = Number(step) || 3600;
  if (!allowedSteps.includes(s)) {
    throw new InputError(`Unsupported Bitstamp OHLC step "${step}". Allowed steps (seconds): ${allowedSteps.join(', ')}.`);
  }
  const capped = Math.min(50, Math.max(1, Number(limit) || 12));
  const raw = await fetchText(`${BASE_URL}/ohlc/${encodeURIComponent(p)}/?step=${s}&limit=${capped}`, { cacheTtl: 60 });
  const parsed = JSON.parse(raw);
  const rows = Array.isArray(parsed?.data?.ohlc) ? parsed.data.ohlc : [];
  const candles = rows.map((c) => ({
    timestamp: Number(c.timestamp),
    iso_time: new Date(Number(c.timestamp) * 1000).toISOString(),
    open: Number(c.open),
    high: Number(c.high),
    low: Number(c.low),
    close: Number(c.close),
    volume: Number(c.volume),
  }));
  const latest = candles[candles.length - 1] || null;

  return {
    summary: `Bitstamp ${parsed?.data?.pair || p.toUpperCase()} (${s}s OHLC): returned ${candles.length} candle(s), latest close ${latest?.close ?? 'n/a'}.`,
    pair: parsed?.data?.pair || p.toUpperCase(),
    step_seconds: s,
    count: candles.length,
    candles,
  };
}

export async function getBitstampOrderbook(fetchText, { pair, depth = 10 }) {
  const p = normalizePair(pair);
  const count = Math.min(50, Math.max(1, Number(depth) || 10));
  const raw = await fetchText(`${BASE_URL}/order_book/${encodeURIComponent(p)}/`, { cacheTtl: 30 });
  const book = JSON.parse(raw);
  const bids = (book.bids || []).slice(0, count).map(([price, amount]) => ({
    price: Number(price),
    amount: Number(amount),
  }));
  const asks = (book.asks || []).slice(0, count).map(([price, amount]) => ({
    price: Number(price),
    amount: Number(amount),
  }));
  const bestBid = bids[0]?.price ?? null;
  const bestAsk = asks[0]?.price ?? null;
  const spread = bestBid !== null && bestAsk !== null ? Number((bestAsk - bestBid).toFixed(6)) : null;
  const spreadBps = spread !== null && bestBid > 0 ? Number(((spread / bestBid) * 10000).toFixed(2)) : null;
  const totalBidVol = Number(bids.reduce((acc, b) => acc + b.amount, 0).toFixed(6));
  const totalAskVol = Number(asks.reduce((acc, a) => acc + a.amount, 0).toFixed(6));
  const imbalance =
    totalBidVol + totalAskVol > 0
      ? Number(((totalBidVol - totalAskVol) / (totalBidVol + totalAskVol)).toFixed(4))
      : 0;

  return {
    summary: `Bitstamp ${p.toUpperCase()} orderbook (${count} levels): best bid ${bestBid}, best ask ${bestAsk}, spread ${spread} (${spreadBps} bps), imbalance ${imbalance}.`,
    pair: p,
    timestamp: Number(book.timestamp),
    depth: count,
    best_bid: bestBid,
    best_ask: bestAsk,
    spread,
    spread_bps: spreadBps,
    total_bid_volume: totalBidVol,
    total_ask_volume: totalAskVol,
    volume_imbalance: imbalance,
    bids,
    asks,
  };
}

export async function listBitstampTradingPairs(fetchText, { search = '', limit = 25 } = {}) {
  const raw = await fetchText(`${BASE_URL}/trading-pairs-info/`, { cacheTtl: 3600 });
  const rows = JSON.parse(raw);
  const q = String(search || '').trim().toLowerCase();
  const capped = Math.min(100, Math.max(1, Number(limit) || 25));

  const pairs = (Array.isArray(rows) ? rows : [])
    .map((item) => ({
      name: item.name,
      url_symbol: item.url_symbol,
      base_decimals: item.base_decimals ?? null,
      counter_decimals: item.counter_decimals ?? null,
      minimum_order: item.minimum_order || null,
      trading: item.trading || null,
      description: item.description || null,
    }))
    .filter((item) => {
      if (!q) return true;
      return (
        String(item.name || '').toLowerCase().includes(q) ||
        String(item.url_symbol || '').toLowerCase().includes(q) ||
        String(item.description || '').toLowerCase().includes(q)
      );
    });

  const sliced = pairs.slice(0, capped);
  return {
    summary: `Bitstamp trading pairs: returned ${sliced.length} of ${pairs.length} matching pairs.`,
    total_matching: pairs.length,
    count: sliced.length,
    pairs: sliced,
  };
}

export async function getBitstampRecentTrades(fetchText, { pair, time = 'hour', limit = 15 }) {
  const p = normalizePair(pair);
  const windowName = String(time || 'hour').trim().toLowerCase();
  if (!['minute', 'hour', 'day'].includes(windowName)) {
    throw new InputError(`Invalid time window "${time}". Choose "minute", "hour", or "day".`);
  }
  const capped = Math.min(50, Math.max(1, Number(limit) || 15));
  const raw = await fetchText(`${BASE_URL}/transactions/${encodeURIComponent(p)}/?time=${windowName}`, { cacheTtl: 30 });
  const rows = JSON.parse(raw);
  const trades = (Array.isArray(rows) ? rows : []).slice(0, capped).map((t) => ({
    trade_id: String(t.tid),
    timestamp: Number(t.date),
    iso_time: new Date(Number(t.date) * 1000).toISOString(),
    price: Number(t.price),
    amount: Number(t.amount),
    side: String(t.type) === '0' ? 'buy' : 'sell',
  }));

  return {
    summary: `Bitstamp ${p.toUpperCase()} recent trades (${windowName}): returned ${trades.length} trade(s), latest price ${trades[0]?.price ?? 'n/a'}.`,
    pair: p,
    time_window: windowName,
    count: trades.length,
    trades,
  };
}
