import React from 'react';
import { Download } from 'lucide-react';
import { PostcodeResult } from '../lib/supabase';

interface ResultsTableProps {
  results: PostcodeResult[];
  onDownload: () => void;
  originalHeaders?: string[];
}

export function ResultsTable({ results, onDownload, originalHeaders = [] }: ResultsTableProps) {
  if (results.length === 0) {
    return null;
  }

  // Get all original CSV columns, excluding our added fields
  const excludeKeys = new Set(['originalPostcode', 'normalizedPostcode', 'fundingArea', 'eligible']);
  const originalColumns = Object.keys(results[0] || {}).filter(key => !excludeKeys.has(key));

  const allHeaders = [...originalColumns, 'Funding Area', 'Eligible'];

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Validation Results</h3>
          <p className="text-sm text-gray-600 mt-1">
            {results.length} postcodes processed • {results.filter(r => r.eligible === 'Yes').length} eligible
          </p>
        </div>
        <button
          onClick={onDownload}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#00703c] text-white rounded-lg hover:bg-[#005a31] transition-colors focus:outline-none focus:ring-2 focus:ring-[#00703c] focus:ring-offset-2"
        >
          <Download size={16} />
          Download CSV
        </button>
      </div>

      <div className="overflow-x-auto max-h-96">
        <table className="w-full">
          <thead className="bg-gray-50 sticky top-0">
            <tr>
              {allHeaders.map((header, index) => (
                <th
                  key={index}
                  className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b border-gray-200"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {results.map((result, index) => (
              <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                {originalColumns.map((column, colIndex) => (
                  <td key={colIndex} className="px-4 py-3 text-sm text-gray-900">
                    {result[column] || ''}
                  </td>
                ))}
                <td className="px-4 py-3 text-sm text-gray-900">
                  {result.fundingArea || '-'}
                </td>
                <td className="px-4 py-3 text-sm">
                  <span
                    className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                      result.eligible === 'Yes'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {result.eligible}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}