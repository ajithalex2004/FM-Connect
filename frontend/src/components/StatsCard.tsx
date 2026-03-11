import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface StatsCardProps {
    title: string;
    value: string | number;
    icon: LucideIcon;
    color?: string;
    subtext?: string;
}

const StatsCard: React.FC<StatsCardProps> = ({ title, value, icon: Icon, color = "blue", subtext }) => {
    const colorClasses = {
        blue: "text-blue-600 bg-blue-50",
        green: "text-green-600 bg-green-50",
        orange: "text-orange-600 bg-orange-50",
        purple: "text-purple-600 bg-purple-50",
    };

    const activeColor = colorClasses[color as keyof typeof colorClasses] || colorClasses.blue;

    return (
        <div className="bg-white overflow-hidden rounded-xl shadow-sm border border-gray-100 p-5 flex items-center justify-between">
            <div>
                <p className="text-sm font-medium text-gray-500 truncate">{title}</p>
                <p className="mt-1 text-3xl font-semibold text-gray-900">{value}</p>
                {subtext && <p className="mt-1 text-xs text-gray-400">{subtext}</p>}
            </div>
            <div className={`p-3 rounded-lg ${activeColor}`}>
                <Icon className="h-6 w-6" />
            </div>
        </div>
    );
};

export default StatsCard;
