import React from 'react';
import { ChevronDown } from 'lucide-react';

interface PostcodeColumnSelectorProps {
  headers: string[];
  selectedColumn: string;
  onColumnChange: (column: string) => void;
  disabled?: boolean;
}

export function PostcodeColumnSelector({ 
  headers, 
  selectedColumn, 
  onColumnChange, 
  disabled = false 
}: PostcodeColumnSelectorProps) {
  if (headers.length === 0) return null;

  return (
    <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
      <label className="block text-sm font-medium text-green-900 mb-2">
        Select Postcode Column
      </label>
      <div className="relative">
        <select
          value={selectedColumn}
          onChange={(e) => onColumnChange(e.target.value)}
          disabled={disabled}
          className="w-full px-3 py-2 border border-green-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#00703c] focus:border-[#00703c] disabled:bg-gray-50 disabled:cursor-not-allowed appearance-none pr-10"
        >
          {headers.map((header) => (
            <option key={header} value={header}>
              {header}
            </option>
          ))}
        </select>
        <ChevronDown size={20} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" />
      </div>
      <p className="text-xs text-green-700 mt-1">
        Choose which column contains the postcodes to validate
      </p>
    </div>
  );
}