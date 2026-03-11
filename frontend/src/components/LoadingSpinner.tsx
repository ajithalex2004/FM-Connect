import React from 'react';
import logo from '../assets/logo.png';

const LoadingSpinner: React.FC<{ message?: string }> = ({ message = "Loading..." }) => {
    return (
        <div className="flex flex-col items-center justify-center h-full min-h-[300px] w-full bg-white/50 backdrop-blur-sm rounded-xl">
            <div className="relative flex items-center justify-center mb-6">
                {/* Outer Spinning Ring - Blue/Cyan theme */}
                <div className="absolute animate-spin rounded-full h-32 w-32 border-t-4 border-b-4 border-cyan-500 border-l-transparent border-r-transparent opacity-80"></div>

                {/* Inner Spinning Ring - Slower, Reverse */}
                <div className="absolute animate-spin-reverse rounded-full h-24 w-24 border-l-4 border-r-4 border-blue-600 border-t-transparent border-b-transparent opacity-60" style={{ animationDirection: 'reverse', animationDuration: '2s' }}></div>

                {/* Logo in Center */}
                <div className="relative z-10 bg-white rounded-full p-2 shadow-sm">
                    <img src={logo} alt="Loading" className="h-12 w-auto object-contain animate-pulse" />
                </div>
            </div>
            {message && <p className="text-gray-500 font-medium tracking-wide animate-pulse uppercase text-xs">{message}</p>}
        </div>
    );
};

export default LoadingSpinner;
