import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, X, Check } from 'lucide-react';

interface MultiSelectProps {
  options: string[];
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function MultiSelect({ options, value, onChange, placeholder = "Select options...", disabled = false }: MultiSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleOption = (option: string) => {
    if (value.includes(option)) {
      onChange(value.filter(v => v !== option));
    } else {
      onChange([...value, option]);
    }
  };

  const removeOption = (option: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(value.filter(v => v !== option));
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <div
        className={`min-h-[42px] w-full px-3 py-2 border border-gray-300 rounded-lg bg-white cursor-pointer flex items-center justify-between transition-colors ${
          disabled ? 'bg-gray-50 cursor-not-allowed' : 'hover:border-[#00703c] focus-within:border-[#00703c] focus-within:ring-2 focus-within:ring-green-200'
        }`}
        onClick={() => !disabled && setIsOpen(!isOpen)}
      >
        <div className="flex flex-wrap gap-1 flex-1 min-h-[24px]">
          {value.length === 0 ? (
            <span className="text-gray-500 py-1">{placeholder}</span>
          ) : (
            value.map((option) => (
              <span
                key={option}
                className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-800 rounded text-sm"
              >
                {option}
                {!disabled && (
                  <button
                    onClick={(e) => removeOption(option, e)}
                    className="hover:bg-green-200 rounded-full p-0.5 transition-colors"
                  >
                    <X size={12} />
                  </button>
                )}
              </span>
            ))
          )}
        </div>
        <ChevronDown
          size={20}
          className={`text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </div>

      {isOpen && !disabled && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
          {options.length === 0 ? (
            <div className="px-3 py-2 text-gray-500">No options available</div>
          ) : (
            options.map((option) => (
              <div
                key={option}
                className="px-3 py-2 hover:bg-green-50 cursor-pointer flex items-center justify-between transition-colors"
                onClick={() => toggleOption(option)}
              >
                <span>{option}</span>
                {value.includes(option) && <Check size={16} className="text-[#00703c]" />}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}