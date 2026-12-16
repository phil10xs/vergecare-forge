// Trimmed port of the vergesnag trade vocabulary: only what
// media-inference needs (explicit trade-name matching + labels).
export const TRADES = [
  "carpenter",
  "plumber",
  "electrician",
  "bricklayer",
  "plasterer",
  "painter",
  "roofer",
  "tiler",
  "welder",
  "joiner",
  "window fitter",
  "scaffolder",
  "labourer",
  "heating engineer",
  "gas engineer",
  "gardener",
  "cleaner",
] as const;

/** Display label. Multi-word trades keep the later words lowercase ("Heating engineer"). */
export function labelTrade(trade: string): string {
  return trade.charAt(0).toUpperCase() + trade.slice(1);
}

export const TRADE_OPTIONS = [
  ...TRADES.map((trade) => labelTrade(trade)),
  "Other",
] as const;
