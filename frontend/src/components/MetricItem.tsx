import React from 'react';

interface MetricItemProps {
    label: string;
    value: string | number;
    color: 'blue' | 'green' | 'orange' | 'purple';
    subValue?: string;
}

const MetricItem: React.FC<MetricItemProps> = ({ label, value, color, subValue }) => {
    const colorStyles = {
        blue: { bg: 'bg-blue-50', text: 'text-blue-600' },
        green: { bg: 'bg-green-50', text: 'text-green-600' },
        orange: { bg: 'bg-orange-50', text: 'text-orange-600' },
        purple: { bg: 'bg-purple-50', text: 'text-purple-600' },
    };

    const style = colorStyles[color];

    return (
        <div className={`${style.bg} p-4 rounded-xl`}>
            <p className={`text-xs font-semibold ${style.text} uppercase tracking-wide mb-1`}>{label}</p>
            <p className="text-xl font-bold text-gray-800">{value}</p>
            {subValue && <p className={`text-xs ${style.text} mt-1`}>{subValue}</p>}
        </div>
    );
};

export default MetricItem;
