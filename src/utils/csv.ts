import Papa from 'papaparse';
import { PostcodeResult } from '../lib/supabase';

export interface ParsedCSV {
  data: any[];
  headers: string[];
  postcodeColumn: string | null;
  totalRows: number;
}

export function parseCSV(file: File): Promise<ParsedCSV> {
  return new Promise((resolve, reject) => {
    // File validation
    if (!file) {
      reject(new Error('No file provided'));
      return;
    }
    
    if (file.size > 50 * 1024 * 1024) { // 50MB limit
      reject(new Error('File too large. Maximum size is 50MB'));
      return;
    }
    
    if (!file.name.toLowerCase().endsWith('.csv')) {
      reject(new Error('Invalid file type. Only CSV files are allowed'));
      return;
    }
    
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        try {
          const headers = results.meta.fields || [];
          const data = results.data.slice(0, 30000); // Enforce 30k limit
          
          // Try to find postcode column
          const postcodeColumn = findPostcodeColumn(headers);
          
          resolve({
            data,
            headers,
            postcodeColumn,
            totalRows: data.length
          });
        } catch (error) {
          reject(error);
        }
      },
      error: (error) => {
        reject(new Error(`CSV parsing failed: ${error.message}`));
      }
    });
  });
}

function findPostcodeColumn(headers: string[]): string | null {
  const postcodePatterns = [
    /^postcode$/i,
    /^post[_\s]?code$/i,
    /^postal[_\s]?code$/i,
    /^zip[_\s]?code$/i,
    /^zip$/i,
    /postcode/i,
    /postal/i
  ];

  for (const pattern of postcodePatterns) {
    const match = headers.find(header => pattern.test(header));
    if (match) return match;
  }

  // If no postcode column found, return the first column as default
  return headers.length > 0 ? headers[0] : null;
}

export function extractPostcodesFromCSV(data: any[], postcodeColumn: string): string[] {
  return data
    .map(row => {
      const postcode = row[postcodeColumn];
      return typeof postcode === 'string' ? postcode.trim() : '';
    })
    .filter(postcode => postcode.length > 0);
}

export function generateResultsCSV(results: PostcodeResult[], originalHeaders: string[] = []): string {
  // Get all original CSV columns (excluding our added fields)
  const excludeKeys = new Set(['originalPostcode', 'normalizedPostcode', 'fundingArea', 'eligible']);
  const originalColumns = Object.keys(results[0] || {}).filter(key => !excludeKeys.has(key));
  
  // Build final headers: original CSV columns + our new columns (no duplicate Postcode column)
  const finalHeaders = [...originalColumns, 'Funding Area', 'Eligible'];
  
  // Build rows
  const rows = results.map(result => {
    const row: any = {};
    
    // Add original CSV data
    originalColumns.forEach(column => {
      row[column] = result[column] || '';
    });
    
    // Add our analysis columns (no duplicate Postcode)
    row['Funding Area'] = result.fundingArea || '';
    row['Eligible'] = result.eligible;
    
    return row;
  });

  return Papa.unparse({
    fields: finalHeaders,
    data: rows
  });
}

export function downloadCSV(csvContent: string, filename: string = 'postcode-results.csv') {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}