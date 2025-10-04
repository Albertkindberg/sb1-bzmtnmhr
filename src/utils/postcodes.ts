export function normalizePostcode(postcode: string): string {
  if (typeof postcode !== 'string') {
    return '';
  }
  return postcode.replace(/\s+/g, '').toUpperCase().trim();
}

export function validatePostcodeFormat(postcode: string): boolean {
  if (typeof postcode !== 'string' || postcode.length === 0) {
    return false;
  }
  
  // Basic UK postcode pattern validation
  const ukPostcodeRegex = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;
  return ukPostcodeRegex.test(postcode.trim());
}

export function extractPostcodesFromText(text: string): string[] {
  if (typeof text !== 'string') {
    return [];
  }
  
  return text
    .split('\n')
    .map(line => typeof line === 'string' ? line.trim() : '')
    .filter(line => line.length > 0)
    .slice(0, 30000); // Enforce 30k limit
}

export function chunkArray<T>(array: T[], chunkSize: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += chunkSize) {
    chunks.push(array.slice(i, i + chunkSize));
  }
  return chunks;
}