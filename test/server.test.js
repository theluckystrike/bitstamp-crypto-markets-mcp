import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  InputError,
  getBitstampOhlc,
  getBitstampOrderbook,
  getBitstampRecentTrades,
  getBitstampTicker,
  listBitstampTradingPairs,
} from '../src/core.js';

const mockFetch = async (url) => {
  if (url.includes('/ticker/')) {
    return JSON.stringify({
      timestamp: '1796399931',
      open: '52760.50',
      high: '55003.65',
      low: '50000.00',
      last: '51148.69',
      volume: '6207.55',
      vwap: '52224.02',
      bid: '51130.00',
      ask: '51140.00',
      open_24: '54590.00',
      percent_change: '-6.30',
    });
  }
  if (url.includes('/ohlc/')) {
    return JSON.stringify({
      data: {
        pair: 'BTC/USD',
        ohlc: [
          { timestamp: '1796389200', open: '51895.91', high: '52661.40', low: '51680.00', close: '51812.83', volume: '164.97' },
        ],
      },
    });
  }
  if (url.includes('/order_book/')) {
    return JSON.stringify({
      timestamp: '1796399932',
      bids: [['51130.00', '2.5'], ['51120.00', '1.5']],
      asks: [['51140.00', '1.0'], ['51150.00', '1.0']],
    });
  }
  if (url.includes('/trading-pairs-info/')) {
    return JSON.stringify([
      { name: 'BTC/USD', url_symbol: 'btcusd', base_decimals: 8, counter_decimals: 2, minimum_order: '10.0 USD', trading: 'Enabled', description: 'Bitcoin / U.S. dollar' },
    ]);
  }
  if (url.includes('/transactions/')) {
    return JSON.stringify([
      { tid: '690010142', date: '1796399933', price: '51135.50', amount: '0.25', type: '0' },
    ]);
  }
  throw new Error(`Unexpected URL: ${url}`);
};

describe('bitstamp-crypto-markets-mcp core', () => {
  it('fetches ticker and computes spread', async () => {
    const res = await getBitstampTicker(mockFetch, { pair: 'BTC/USD' });
    assert.equal(res.pair, 'btcusd');
    assert.equal(res.spread, 10);
  });

  it('fetches orderbook depth and volume imbalance', async () => {
    const book = await getBitstampOrderbook(mockFetch, { pair: 'btcusd', depth: 2 });
    assert.equal(book.best_bid, 51130);
    assert.equal(book.best_ask, 51140);
    assert.equal(book.total_bid_volume, 4);
    assert.equal(book.total_ask_volume, 2);
  });

  it('fetches OHLC candles, trading pairs, and recent trades', async () => {
    const ohlc = await getBitstampOhlc(mockFetch, { pair: 'btcusd', step: 3600, limit: 5 });
    assert.equal(ohlc.candles[0].close, 51812.83);
    const pairs = await listBitstampTradingPairs(mockFetch, { search: 'btc' });
    assert.equal(pairs.count, 1);
    const trades = await getBitstampRecentTrades(mockFetch, { pair: 'btcusd', time: 'hour', limit: 5 });
    assert.equal(trades.trades[0].side, 'buy');
  });

  it('validates invalid pair and OHLC step', async () => {
    await assert.rejects(() => getBitstampTicker(mockFetch, { pair: '!!' }), InputError);
    await assert.rejects(() => getBitstampOhlc(mockFetch, { pair: 'btcusd', step: 42 }), InputError);
  });
});
