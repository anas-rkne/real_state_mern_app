import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { MapPinIcon } from '@heroicons/react/24/outline';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

interface MapPreviewProps {
  coordinates: [number, number];
  title?: string;
  className?: string;
}

export default function MapPreview({ coordinates, title, className = '' }: MapPreviewProps) {
  const position: [number, number] = [coordinates[1], coordinates[0]];

  return (
    <div className={`bg-white rounded-2xl p-6 shadow-lg border border-gray-100 ${className}`}>
      <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
        <MapPinIcon className="w-5 h-5 text-blue-600" />
        الموقع على الخريطة
      </h2>
      <div className="w-full h-[300px] rounded-xl overflow-hidden border border-gray-200">
        <MapContainer
          center={position}
          zoom={15}
          style={{ height: '100%', width: '100%' }}
          scrollWheelZoom={false}
          dragging={false}
          zoomControl={false}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker position={position}>
            <Popup>{title || 'موقع العقار'}</Popup>
          </Marker>
        </MapContainer>
      </div>
    </div>
  );
}
