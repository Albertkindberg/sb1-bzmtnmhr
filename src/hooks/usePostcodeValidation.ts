import { useState, useCallback } from 'react';
import { supabase, FundingArea, PostcodeResult } from '../lib/supabase';
import { normalizePostcode, chunkArray } from '../utils/postcodes';

export interface ValidationProgress {
  current: number;
  total: number;
  isValidating: boolean;
}

export function usePostcodeValidation() {
  const [progress, setProgress] = useState<ValidationProgress>({
    current: 0,
    total: 0,
    isValidating: false
  });

  const validatePostcodes = useCallback(async (
    postcodes: string[],
    selectedAreas: string[],
    originalData: any[] = []
  ): Promise<PostcodeResult[]> => {
    setProgress({ current: 0, total: postcodes.length, isValidating: true });

    try {
      const results: PostcodeResult[] = [];
      const normalizedPostcodes = postcodes.map(normalizePostcode);
      console.log('Normalized input postcodes:', normalizedPostcodes);
      const chunks = chunkArray(normalizedPostcodes, 500);

      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        console.log('Querying Supabase with chunk:', chunk);
        
        // Query Supabase for this chunk - normalize database postcodes on-the-fly
        const { data: fundingData, error } = await supabase
          .from('funding_areas')
          .select('postcode, area')
          .in('postcode', chunk.map(pc => {
            // Convert normalized postcode back to spaced format for database lookup
            // e.g., "BN12N2" -> "BN1 2N2"
            const match = pc.match(/^([A-Z]{1,2})(\d{1,2}[A-Z]?)(\d)([A-Z]{2})$/);
            if (match) {
              return `${match[1]}${match[2]} ${match[3]}${match[4]}`;
            }
            return pc; // fallback to original if pattern doesn't match
          }));

        if (error) {
          console.error('Supabase query error:', error);
          throw new Error(`Database query failed: ${error.message}`);
        }

        console.log('Supabase fundingData received:', fundingData);

        // Create a map for quick lookup
        const fundingMap = new Map<string, string>();
        (fundingData as FundingArea[]).forEach(item => {
          // Normalize the database postcode for mapping
          const normalizedDbPostcode = normalizePostcode(item.postcode);
          fundingMap.set(normalizedDbPostcode, item.area);
        });

        console.log('Funding map created:', Object.fromEntries(fundingMap));

        // Process this chunk
        const chunkStartIndex = i * 500;
        for (let j = 0; j < chunk.length; j++) {
          const originalIndex = chunkStartIndex + j;
          const originalPostcode = postcodes[originalIndex];
          const normalizedPostcode = chunk[j];
          const fundingArea = fundingMap.get(normalizedPostcode) || null;
          
          console.log(`Processing postcode: ${originalPostcode} -> ${normalizedPostcode} -> Area: ${fundingArea}`);
          
          // Mark as eligible only if funding area is found AND it's in selected areas
          const isEligible = fundingArea && selectedAreas.includes(fundingArea);
          
          console.log(`Eligible check: Area found: ${!!fundingArea}, In selected areas: ${fundingArea ? selectedAreas.includes(fundingArea) : false}, Final eligible: ${isEligible}`);
          
          const result: PostcodeResult = {
            originalPostcode,
            normalizedPostcode,
            fundingArea,
            eligible: isEligible ? 'Yes' : 'No',
            // Include original CSV data if available
            ...(originalData[originalIndex] || {})
          };

          results.push(result);
        }

        // Update progress
        setProgress({
          current: Math.min((i + 1) * 500, postcodes.length),
          total: postcodes.length,
          isValidating: true
        });

        // Small delay to prevent overwhelming the API
        if (i < chunks.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }

      setProgress({ current: postcodes.length, total: postcodes.length, isValidating: false });
      return results;

    } catch (error) {
      setProgress({ current: 0, total: 0, isValidating: false });
      throw error;
    }
  }, []);

  return {
    validatePostcodes,
    progress
  };
}