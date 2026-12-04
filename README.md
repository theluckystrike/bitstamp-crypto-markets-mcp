# bitstamp-crypto-markets-mcp

Live Bitstamp regulated crypto exchange tickers, OHLC candlesticks, orderbook depth, trading pairs, and executed trades over Model Context Protocol (MCP). Quantitative researchers, treasury desks, liquidity monitors, and trading tools can inspect live spot markets on Bitstamp without an API key or account. It connects right away.

## Hosted endpoint

Point any Streamable HTTP MCP client at the free hosted Cloudflare Worker endpoint.

```text
https://bitstamp-crypto-markets-mcp.lipmichal.workers.dev/mcp
```

## Available tools

| Tool | Purpose |
| --- | --- |
| `get_bitstamp_ticker` | Fetch live Bitstamp last price, bid, ask, spread in basis points, 24h volume, VWAP, high, low, and percent change |
| `get_bitstamp_ohlc` | Pull OHLC candlestick bars (open, high, low, close, volume) across intervals from 60 seconds to 3 days |
| `get_bitstamp_orderbook` | Retrieve live Bitstamp orderbook depth with top bids, asks, spread, and bid/ask volume imbalance |
| `list_bitstamp_trading_pairs` | Search Bitstamp tradable currency pairs with URL symbols, precision decimals, and minimum order sizes |
| `get_bitstamp_recent_trades` | Inspect recent executed trades on Bitstamp with trade ID, price, amount, buy/sell side, and timestamp |

## Client configuration

Add the remote URL to Claude Desktop, Cursor, or VS Code MCP settings.

```json
{
  "mcpServers": {
    "bitstamp-crypto-markets": {
      "url": "https://bitstamp-crypto-markets-mcp.lipmichal.workers.dev/mcp"
    }
  }
}
```

## Run locally over stdio

You can also run the server locally on Node 20 or newer over stdio.

```bash
npm install
npm start
```

## Compliance and reliability

Every upstream request queries `www.bitstamp.net/api/v2/` with a polite `User-Agent` header and automatic retry on transient network or 5xx errors. Cloudflare edge caching applies only to HTTP 2xx responses, so upstream faults don't linger in cache. All five tools declare read-only, non-destructive, idempotent, open-world annotations, and the Worker negotiates newer MCP protocol versions down to the SDK version cleanly.

## More MCP servers and readiness check

This server belongs to the public MCP directory maintained by MCPStamp and Zovo.

- [Free live-data MCP directory](https://www.mcpstamp.com/free-servers/) with hosted keyless endpoints and client setup guides.
- [Free MCP readiness checker](https://www.mcpstamp.com/check/) to score any MCP server for Claude, ChatGPT, and registry submission.
- [MCP Readiness Audit ($490)](https://www.mcpstamp.com/services/#audit) for teams shipping a production server who want a hands-on security, schema, and store review.
- [Zovo Pro MCP Bundle ($39 one-time)](https://mcp.zovo.one/buy/bundle?src=gh.bitstamp-crypto-markets-mcp) with hosted commercial servers and priority endpoints.
