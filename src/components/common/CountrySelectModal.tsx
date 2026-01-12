import { Globe, Search, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { COUNTRIES, Country } from '../../utils/countries';

interface CountrySelectModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (country: Country) => void;
    selectedCountry: string;
    isDarkMode: boolean;
}

const CountrySelectModal: React.FC<CountrySelectModalProps> = ({
    isOpen,
    onClose,
    onSelect,
    selectedCountry,
    isDarkMode
}) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [filteredCountries, setFilteredCountries] = useState<typeof COUNTRIES[number][]>([...COUNTRIES]);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const modalRef = useRef<HTMLDivElement>(null);

    // Filter countries based on search term
    useEffect(() => {
        if (searchTerm.trim() === '') {
            setFilteredCountries([...COUNTRIES]);
        } else {
            const filtered = COUNTRIES.filter(country =>
                country.name.toLowerCase().includes(searchTerm.toLowerCase())
            );
            setFilteredCountries(filtered);
        }
    }, [searchTerm]);

    // Focus search input when modal opens
    useEffect(() => {
        if (isOpen && searchInputRef.current) {
            searchInputRef.current.focus();
        }
    }, [isOpen]);

    // Reset search when modal closes
    useEffect(() => {
        if (!isOpen) {
            setSearchTerm('');
        }
    }, [isOpen]);

    // Handle escape key
    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isOpen) {
                onClose();
            }
        };

        document.addEventListener('keydown', handleEscape);
        return () => document.removeEventListener('keydown', handleEscape);
    }, [isOpen, onClose]);

    // Handle click outside modal
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (modalRef.current && !modalRef.current.contains(e.target as Node) && isOpen) {
                onClose();
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen, onClose]);

    const handleCountrySelect = (country: typeof COUNTRIES[number]) => {
        onSelect(country.name);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/50 backdrop-blur-sm"
                onClick={onClose}
            />

            {/* Modal */}
            <div
                ref={modalRef}
                className={`relative w-full max-w-md max-h-[80vh] rounded-2xl shadow-2xl ${isDarkMode
                    ? 'glass border border-white/10'
                    : 'bg-white border border-gray-200'
                    }`}
            >
                {/* Header */}
                <div className={`flex items-center justify-between p-6 border-b ${isDarkMode ? 'border-white/10' : 'border-gray-200'
                    }`}>
                    <div className="flex items-center">
                        <Globe className="h-5 w-5 mr-2 text-cyan-500" />
                        <h2 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'
                            }`}>
                            Select Country
                        </h2>
                    </div>
                    <button
                        onClick={onClose}
                        className={`p-2 rounded-lg hover:bg-opacity-10 hover:bg-gray-500 transition-colors ${isDarkMode ? 'text-gray-400 hover:text-white' : 'text-gray-500 hover:text-gray-700'
                            }`}
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Search Bar */}
                <div className="p-6 pb-4">
                    <div className="relative">
                        <Search className={`absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'
                            }`} />
                        <input
                            ref={searchInputRef}
                            type="text"
                            placeholder="Search countries..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className={`w-full pl-10 pr-4 py-3 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent ${isDarkMode
                                ? 'glass border border-white/10 text-white placeholder-gray-400'
                                : 'bg-gray-50 border border-gray-300 text-gray-900 placeholder-gray-500'
                                }`}
                        />
                    </div>
                </div>

                {/* Countries List */}
                <div className="px-6 pb-6">
                    <div className={`max-h-80 overflow-y-auto rounded-lg ${isDarkMode ? 'scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-gray-800' : 'scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100'
                        }`}>
                        {filteredCountries.length > 0 ? (
                            <div className="space-y-1">
                                {filteredCountries.map((country) => (
                                    <button
                                        key={country.name}
                                        onClick={() => handleCountrySelect(country)}
                                        className={`w-full text-left px-4 py-3 rounded-lg transition-colors flex items-center ${selectedCountry === country.name
                                            ? isDarkMode
                                                ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                                                : 'bg-cyan-50 text-cyan-700 border border-cyan-200'
                                            : isDarkMode
                                                ? 'text-gray-300 hover:bg-white/5 hover:text-white'
                                                : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                                            }`}
                                    >
                                        <span className="text-lg mr-3">{country.flag}</span>
                                        <span>{country.name}</span>
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <div className={`text-center py-8 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'
                                }`}>
                                <Search className="h-8 w-8 mx-auto mb-2 opacity-50" />
                                <p>No countries found</p>
                                <p className="text-sm mt-1">Try a different search term</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CountrySelectModal;
