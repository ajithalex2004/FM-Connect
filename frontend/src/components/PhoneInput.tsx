import React, { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface PhoneInputProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    required?: boolean;
}

const COUNTRY_CODES = [
    { code: '+971', country: 'UAE', flag: '🇦🇪' },
    { code: '+91', country: 'IND', flag: '🇮🇳' },
    { code: '+1', country: 'USA', flag: '🇺🇸' },
    { code: '+44', country: 'UK', flag: '🇬🇧' },
    { code: '+966', country: 'KSA', flag: '🇸🇦' },
];

export const PhoneInput: React.FC<PhoneInputProps> = ({ label, value, onChange, required }) => {
    const [countryCode, setCountryCode] = useState('+971');
    const [phoneNumber, setPhoneNumber] = useState('');

    useEffect(() => {
        // Initialize from value if present
        if (value) {
            // Simple parsing logic, can be improved
            const foundCode = COUNTRY_CODES.find(c => value.startsWith(c.code));
            if (foundCode) {
                setCountryCode(foundCode.code);
                setPhoneNumber(value.replace(foundCode.code, ''));
            } else {
                setPhoneNumber(value);
            }
        }
    }, [value]);

    const handleCodeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const newCode = e.target.value;
        setCountryCode(newCode);
        onChange(`${newCode}${phoneNumber}`);
    };

    const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newNumber = e.target.value;
        setPhoneNumber(newNumber);
        onChange(`${countryCode}${newNumber}`);
    };

    return (
        <div className="w-full">
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
                {label} {required && <span className="text-red-500">*</span>}
            </label>
            <div className="flex gap-3">
                <div className="relative">
                    <select
                        value={countryCode}
                        onChange={handleCodeChange}
                        className="
                            appearance-none
                            h-[42px]
                            pl-10 pr-8 py-2.5
                            bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg
                            focus:ring-blue-500 focus:border-blue-500
                            outline-none cursor-pointer
                            flex items-center
                        "
                    >
                        {COUNTRY_CODES.map((c) => (
                            <option key={c.code} value={c.code}>
                                {c.code}
                            </option>
                        ))}
                    </select>
                    <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                        <span className="text-lg">{COUNTRY_CODES.find(c => c.code === countryCode)?.flag}</span>
                    </div>
                    <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
                        <ChevronDown className="w-4 h-4 text-gray-500" />
                    </div>
                </div>

                <input
                    type="tel"
                    value={phoneNumber}
                    onChange={handleNumberChange}
                    className="
                        flex-1 px-4 py-2.5
                        bg-white border border-gray-300 text-gray-900 text-sm rounded-lg
                        focus:ring-1 focus:ring-blue-500 focus:border-blue-500
                        outline-none transition-all duration-200
                        placeholder-gray-400
                    "
                    placeholder="Phone number"
                    required={required}
                />
            </div>
        </div>
    );
};
