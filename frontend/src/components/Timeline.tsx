import React from 'react';
import { Flag, Play, MapPin, Truck, Check } from 'lucide-react';

export interface TimelineEvent {
    id: string;
    status: 'Completed' | 'Started' | 'Arrived' | 'Moving' | 'Accepted';
    title: string;
    timestamp: string;
    date: string;
    notes?: string;
    user: string;
    role: string;
    location?: string;
}

const StatusIcon = ({ status }: { status: TimelineEvent['status'] }) => {
    switch (status) {
        case 'Completed':
            return <div className="bg-green-100 p-2 rounded-full border-4 border-white shadow-sm"><Flag className="w-5 h-5 text-green-600" fill="currentColor" /></div>;
        case 'Started':
            return <div className="bg-blue-100 p-2 rounded-full border-4 border-white shadow-sm"><Play className="w-5 h-5 text-blue-600" fill="currentColor" /></div>;
        case 'Arrived':
            return <div className="bg-orange-100 p-2 rounded-full border-4 border-white shadow-sm"><MapPin className="w-5 h-5 text-orange-600" fill="currentColor" /></div>;
        case 'Moving':
            return <div className="bg-orange-100 p-2 rounded-full border-4 border-white shadow-sm"><Truck className="w-5 h-5 text-orange-600" fill="currentColor" /></div>; // Using Truck for moving
        default:
            return <div className="bg-gray-100 p-2 rounded-full border-4 border-white shadow-sm"><Check className="w-5 h-5 text-gray-600" /></div>;
    }
};

const TimelineItem = ({ event, isLast }: { event: TimelineEvent; isLast: boolean }) => {
    return (
        <div className="relative flex gap-4 pb-8">
            {/* Connector Line */}
            {!isLast && (
                <div className="absolute left-[19px] top-10 bottom-0 w-1 bg-blue-100" />
            )}

            {/* Icon */}
            <div className="relative z-10 flex-shrink-0">
                <StatusIcon status={event.status} />
            </div>

            {/* Content */}
            <div className="flex-1 bg-orange-50/30 p-4 rounded-lg border border-orange-100/50"> {/* Subtle bg as seen in screenshot? actually screenshot has white bg for items, just specific items have highlights. Wait, the screenshot shows the timeline items have a light background? No, looks like white or very transparent. Let's make it clean. */}
                <div className="flex justify-between items-start">
                    <div>
                        <h4 className={`text-sm font-bold ${event.status === 'Completed' ? 'text-green-700' :
                            event.status === 'Started' ? 'text-blue-700' :
                                event.status === 'Arrived' ? 'text-orange-700' :
                                    'text-gray-700'
                            }`}>{event.status === 'Arrived' ? 'Arrived at Pickup Location' : event.status}</h4> {/* Custom text mapping if needed */}
                        <p className="text-xs text-gray-500 mt-1">{event.notes}</p>
                        <div className="mt-2 flex items-center gap-2">
                            <span className="text-xs font-medium text-gray-700">{event.user}</span>
                            <span className="text-[10px] bg-gray-200 px-1.5 py-0.5 rounded text-gray-600 uppercase">{event.role}</span>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="text-xs font-semibold text-gray-900">{event.date}</p>
                        <p className="text-xs text-gray-500">{event.timestamp}</p>
                        <p className="text-xs text-gray-400 mt-1">4 days ago</p>
                        {event.location && (
                            <div className="flex items-center justify-end mt-2 text-xs text-gray-500 gap-1">
                                <MapPin className="w-3 h-3" />
                                {event.location}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

interface TimelineProps {
    events: TimelineEvent[];
}

const Timeline: React.FC<TimelineProps> = ({ events }) => {
    return (
        <div className="space-y-0">
            {events.map((event, index) => (
                <TimelineItem key={event.id} event={event} isLast={index === events.length - 1} />
            ))}
        </div>
    );
};

export default Timeline;
