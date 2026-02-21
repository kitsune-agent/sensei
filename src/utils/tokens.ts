export function estimateTokens(text: string): number {
  // Simple heuristic: ~4 characters per token on average
  // This matches the common approximation used by most tokenizers
  return Math.ceil(text.length / 4);
}

export function estimateFileTokens(content: string): number {
  return estimateTokens(content);
}

export function formatTokenCount(tokens: number): string {
  if (tokens >= 1_000_000) {
    return `${(tokens / 1_000_000).toFixed(1)}M`;
  }
  if (tokens >= 1_000) {
    return `${(tokens / 1_000).toFixed(1)}K`;
  }
  return String(tokens);
}
