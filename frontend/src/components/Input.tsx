import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label: string;
}

export const Input: React.FC<InputProps> = ({ label, className = '', ...props }) => {
    return (
        <div className="w-full">
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
                {label}
            </label>
            <input
                className={`
                    w-full px-4 py-2.5 
                    bg-white border text-gray-900 text-sm rounded-lg
                    border-gray-300 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 
                    outline-none transition-all duration-200
                    placeholder-gray-400
                    ${className}
                `}
                {...props}
            />
        </div>
    );
};
