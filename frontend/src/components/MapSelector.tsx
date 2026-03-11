import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default marker icons in React Leaflet with Vite/Webpack
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// Fix the icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: markerIcon2x,
    iconUrl: markerIcon,
    shadowUrl: markerShadow,
});

interface MapSelectorProps {
    onLocationSelect: (lat: number, lng: number) => void;
    initialPosition?: [number, number] | null;
}

const LocationMarker: React.FC<{ onSelect: (lat: number, lng: number) => void, position: [number, number] | null }> = ({ onSelect, position }) => {
    const map = useMapEvents({
        click(e) {
            onSelect(e.latlng.lat, e.latlng.lng);
        },
    });

    useEffect(() => {
        if (position) {
            map.setView(position, map.getZoom(), { animate: true });
        }
    }, [position, map]);

    return position ? <Marker position={position} /> : null;
};

const MapSelector: React.FC<MapSelectorProps> = ({ onLocationSelect, initialPosition }) => {
    // Default to Dubai (approximate center)
    const defaultCenter: [number, number] = [25.2048, 55.2708];
    const [position, setPosition] = useState<[number, number] | null>(initialPosition || null);

    const handleSelect = (lat: number, lng: number) => {
        setPosition([lat, lng]);
        onLocationSelect(lat, lng);
    };

    useEffect(() => {
        if (initialPosition) {
            setPosition(initialPosition);
        }
    }, [initialPosition]);

    return (
        <div className="h-96 w-full rounded-xl overflow-hidden border border-gray-200 z-0 shadow-inner">
            <MapContainer center={initialPosition || defaultCenter} zoom={13} style={{ height: '100%', width: '100%' }}>
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                <LocationMarker onSelect={handleSelect} position={position} />
            </MapContainer>
        </div>
    );
};

export default MapSelector;
