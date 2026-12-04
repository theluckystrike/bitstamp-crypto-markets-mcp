import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  InputError,
  REPO,
  getBitstampOhlc,
  getBitstampOrderbook,
  getBitstampRecentTrades,
  getBitstampTicker,
  listBitstampTradingPairs,
} from './core.js';

export const VERSION = '1.0.1';

export const META = {
  alias: 'bitstamp-crypto-markets',
  metaDescription:
    'Live Bitstamp regulated crypto exchange tickers, OHLC candlesticks, orderbook depth, trading pairs, and recent trades over MCP.',
  intro:
    'Live Bitstamp tickers, OHLC candlesticks, orderbook depth, trading pairs, and recent executed trades.',
};

export const TOOL_INFO = [
  {
    name: 'get_bitstamp_ticker',
    blurb: 'Fetch live Bitstamp ticker with last price, bid, ask, spread in bps, 24h high/low, VWAP, volume, and 24h change.',
  },
  {
    name: 'get_bitstamp_ohlc',
    blurb: 'Retrieve Bitstamp OHLC candlestick bars across intervals from 60 seconds to 3 days.',
  },
  {
    name: 'get_bitstamp_orderbook',
    blurb: 'Retrieve live Bitstamp orderbook depth with top bids, asks, spread, and bid/ask volume imbalance.',
  },
  {
    name: 'list_bitstamp_trading_pairs',
    blurb: 'Search Bitstamp tradable currency pairs with URL symbols, precision decimals, and minimum order sizes.',
  },
  {
    name: 'get_bitstamp_recent_trades',
    blurb: 'Fetch recent executed trades on Bitstamp with trade ID, price, amount, buy/sell side, and timestamp.',
  },
];

const RO = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true };

function ok(data) {
  return {
    content: [{ type: 'text', text: `${data.summary}\n\n${JSON.stringify(data, null, 2)}` }],
    structuredContent: data,
  };
}

function fail(e) {
  const msg = e instanceof Error ? e.message : String(e);
  return {
    isError: true,
    content: [{ type: 'text', text: `${e instanceof InputError ? 'Error' : 'Upstream Bitstamp API error'}: ${msg}` }],
  };
}

const wrap = (fn) => async (a) => {
  try {
    return ok(await fn(a));
  } catch (e) {
    return fail(e);
  }
};

export function createServer(fetchText) {
  const server = new McpServer({ name: REPO, version: VERSION });

  server.registerTool(
    'get_bitstamp_ticker',
    {
      title: 'Get Bitstamp live ticker',
      description:
        'Fetch live Bitstamp ticker data including last price, best bid, best ask, spread in basis points, VWAP, 24h volume, and 24h percent change.',
      inputSchema: {
        pair: z.string().min(4).describe('Bitstamp trading pair (e.g. "btcusd", "ethusd", "btceur", "solusd").'),
      },
      annotations: { title: 'Get Bitstamp live ticker', ...RO },
    },
    wrap((a) => getBitstampTicker(fetchText, a))
  );

  server.registerTool(
    'get_bitstamp_ohlc',
    {
      title: 'Get Bitstamp OHLC candlesticks',
      description:
        'Fetch OHLC candlestick bars (open, high, low, close, volume) for a Bitstamp trading pair.',
      inputSchema: {
        pair: z.string().min(4).describe('Bitstamp trading pair (e.g. "btcusd", "ethusd").'),
        step: z
          .number()
          .int()
          .optional()
          .describe('Candle interval in seconds: 60, 180, 300, 900, 1800, 3600 (default), 7200, 14400, 21600, 43200, 86400, or 259200.'),
        limit: z.number().int().min(1).max(50).optional().describe('Number of candles to return (default 12, max 50).'),
      },
      annotations: { title: 'Get Bitstamp OHLC candlesticks', ...RO },
    },
    wrap((a) => getBitstampOhlc(fetchText, a))
  );

  server.registerTool(
    'get_bitstamp_orderbook',
    {
      title: 'Get Bitstamp orderbook depth',
      description:
        'Retrieve top bid and ask levels from the live Bitstamp orderbook along with spread and bid/ask volume imbalance.',
      inputSchema: {
        pair: z.string().min(4).describe('Bitstamp trading pair (e.g. "btcusd", "ethusd").'),
        depth: z.number().int().min(1).max(50).optional().describe('Number of price levels per side (default 10, max 50).'),
      },
      annotations: { title: 'Get Bitstamp orderbook depth', ...RO },
    },
    wrap((a) => getBitstampOrderbook(fetchText, a))
  );

  server.registerTool(
    'list_bitstamp_trading_pairs',
    {
      title: 'List Bitstamp trading pairs',
      description:
        'Search and list tradable Bitstamp currency pairs with URL symbols, decimals, minimum order sizes, and trading status.',
      inputSchema: {
        search: z.string().optional().describe('Optional filter by symbol or currency name (e.g. "btc", "eth", "eur", "usd").'),
        limit: z.number().int().min(1).max(100).optional().describe('Maximum pairs to return (default 25, max 100).'),
      },
      annotations: { title: 'List Bitstamp trading pairs', ...RO },
    },
    wrap((a) => listBitstampTradingPairs(fetchText, a))
  );

  server.registerTool(
    'get_bitstamp_recent_trades',
    {
      title: 'Get Bitstamp recent executed trades',
      description:
        'Fetch recent executed trades on Bitstamp for a trading pair including price, amount, buy/sell side, and timestamp.',
      inputSchema: {
        pair: z.string().min(4).describe('Bitstamp trading pair (e.g. "btcusd", "ethusd").'),
        time: z.enum(['minute', 'hour', 'day']).optional().describe('Time window to query: "minute", "hour" (default), or "day".'),
        limit: z.number().int().min(1).max(50).optional().describe('Number of recent trades to return (default 15, max 50).'),
      },
      annotations: { title: 'Get Bitstamp recent executed trades', ...RO },
    },
    wrap((a) => getBitstampRecentTrades(fetchText, a))
  );

  return server;
}
