import { Check, ChevronDown } from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import type { LanguageCode } from '../i18n/translations.ts';

export interface SectorOption {
  id: string;
  label: string;
}

interface SectorComboboxProps {
  id: string;
  value: string;
  placeholder: string;
  options: SectorOption[];
  language: LanguageCode;
  maxLength?: number;
  onChange: (value: string) => void;
}

const COMBOBOX_COPY: Record<
  LanguageCode,
  { toggleList: string; useCustomPrefix: string; listboxLabel: string }
> = {
  es: {
    toggleList: 'Mostrar opciones de sector',
    useCustomPrefix: 'Usar',
    listboxLabel: 'Opciones de sector',
  },
  en: {
    toggleList: 'Show sector options',
    useCustomPrefix: 'Use',
    listboxLabel: 'Sector options',
  },
  pt: {
    toggleList: 'Mostrar opções de setor',
    useCustomPrefix: 'Usar',
    listboxLabel: 'Opções de setor',
  },
  fr: {
    toggleList: 'Afficher les options de secteur',
    useCustomPrefix: 'Utiliser',
    listboxLabel: 'Options de secteur',
  },
  it: {
    toggleList: 'Mostra opzioni di settore',
    useCustomPrefix: 'Usa',
    listboxLabel: 'Opzioni di settore',
  },
  de: {
    toggleList: 'Sektor-Optionen anzeigen',
    useCustomPrefix: 'Verwenden',
    listboxLabel: 'Sektor-Optionen',
  },
};

function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function SectorCombobox({
  id,
  value,
  placeholder,
  options,
  language,
  maxLength = 80,
  onChange,
}: SectorComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isFiltering, setIsFiltering] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const copy = COMBOBOX_COPY[language] ?? COMBOBOX_COPY.es;

  // Deduplicate options defensively while preserving order
  const uniqueOptions = useMemo(() => {
    const seen = new Set<string>();
    const list: SectorOption[] = [];
    for (const opt of options) {
      const label = opt.label.trim();
      const key = normalizeText(label);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      list.push({ id: opt.id, label });
    }
    return list;
  }, [options]);

  const normalizedValue = normalizeText(value);
  const isExactPreset = uniqueOptions.some(
    (opt) => normalizeText(opt.label) === normalizedValue
  );

  const filteredOptions = useMemo(() => {
    if (!isFiltering || !normalizedValue || isExactPreset) {
      return uniqueOptions;
    }
    return uniqueOptions.filter((opt) =>
      normalizeText(opt.label).includes(normalizedValue)
    );
  }, [uniqueOptions, isFiltering, normalizedValue, isExactPreset]);

  // Close when clicking/tapping outside the combobox
  useEffect(() => {
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setIsFiltering(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, []);

  const openList = (filterMode: boolean) => {
    setIsOpen(true);
    setIsFiltering(filterMode);
    setActiveIndex(-1);
  };

  const closeList = () => {
    setIsOpen(false);
    setIsFiltering(false);
    setActiveIndex(-1);
  };

  const selectOption = (label: string) => {
    onChange(label);
    closeList();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        openList(false);
        setActiveIndex(0);
        return;
      }
      if (filteredOptions.length === 0) return;
      setActiveIndex((prev) =>
        prev < filteredOptions.length - 1 ? prev + 1 : 0
      );
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        openList(false);
        setActiveIndex(Math.max(filteredOptions.length - 1, 0));
        return;
      }
      if (filteredOptions.length === 0) return;
      setActiveIndex((prev) =>
        prev > 0 ? prev - 1 : filteredOptions.length - 1
      );
      return;
    }

    if (e.key === 'Escape') {
      if (isOpen) {
        e.preventDefault();
        closeList();
      }
      return;
    }

    if (e.key === 'Enter' && isOpen && activeIndex >= 0) {
      const picked = filteredOptions[activeIndex];
      if (picked) {
        e.preventDefault();
        selectOption(picked.label);
      }
      return;
    }

    if (e.key === 'Enter' && isOpen) {
      closeList();
    }
  };

  const listboxId = `${id}-listbox`;
  const showCustomHint =
    isOpen && value.trim().length > 0 && filteredOptions.length === 0;

  return (
    <div ref={containerRef} className="relative">
      <input
        ref={inputRef}
        id={id}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-activedescendant={
          isOpen && activeIndex >= 0 && filteredOptions[activeIndex]
            ? `${id}-option-${filteredOptions[activeIndex].id}`
            : undefined
        }
        name="explora-sector-custom"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        value={value}
        onFocus={() => openList(false)}
        onChange={(e) => {
          onChange(e.target.value);
          setIsOpen(true);
          setIsFiltering(true);
          setActiveIndex(-1);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        maxLength={maxLength}
        className="w-full h-11 pl-3.5 pr-10 bg-[#FBFBF9] border border-[#DFDCD3] text-[14px] text-[#171C19] placeholder:text-[#6B746F] rounded-[10px] focus:border-[#1B4332] focus:bg-white focus:outline-none transition-colors"
      />

      <button
        type="button"
        tabIndex={-1}
        aria-label={copy.toggleList}
        aria-expanded={isOpen}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          if (isOpen) {
            closeList();
          } else {
            inputRef.current?.focus();
            openList(false);
          }
        }}
        className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 inline-flex items-center justify-center rounded-[7px] text-[#4A554F] hover:text-[#1B4332] hover:bg-[#EAF0EC]/70 transition-colors"
      >
        <ChevronDown
          className={`w-4 h-4 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-[#1B4332]' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={copy.listboxLabel}
          className="absolute left-0 right-0 mt-1.5 bg-white border border-[#E6E3DB] rounded-[12px] p-1.5 shadow-[0_12px_32px_rgba(23,28,25,0.10),0_2px_6px_rgba(23,28,25,0.04)] z-40 max-h-[264px] overflow-y-auto"
        >
          {filteredOptions.map((option, idx) => {
            const isSelected = normalizeText(option.label) === normalizedValue;
            const isActive = idx === activeIndex;
            return (
              <button
                key={option.id}
                id={`${id}-option-${option.id}`}
                type="button"
                role="option"
                aria-selected={isSelected}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => selectOption(option.label)}
                className={`w-full text-left px-3 py-2.5 rounded-[8px] text-[14px] flex items-center justify-between gap-2 transition-colors ${
                  isActive || isSelected
                    ? 'bg-[#EAF0EC] text-[#1B4332] font-medium'
                    : 'text-[#171C19] hover:bg-[#F7F6F2]'
                }`}
              >
                <span className="truncate">{option.label}</span>
                {isSelected && (
                  <Check
                    className="w-4 h-4 text-[#1B4332] shrink-0"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}

          {showCustomHint && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => selectOption(value.trim())}
              className="w-full text-left px-3 py-2.5 rounded-[8px] text-[14px] text-[#1B4332] bg-[#F7F6F2] hover:bg-[#EAF0EC] transition-colors flex items-center gap-1.5"
            >
              <span className="text-[#4A554F]">{copy.useCustomPrefix}:</span>
              <span className="font-semibold truncate">&ldquo;{value.trim()}&rdquo;</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
