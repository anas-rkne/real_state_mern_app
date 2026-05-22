import { useState, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import { XMarkIcon } from '@heroicons/react/24/outline';

// Fix Leaflet default icon
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

interface LocationData {
  latitude: number;
  longitude: number;
  address?: string;
}

interface LocationPickerProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (location: LocationData) => void;
  initialLocation?: { latitude: number; longitude: number };
}

function DraggableMarker({
  position,
  onPositionChange,
}: {
  position: [number, number];
  onPositionChange: (pos: [number, number]) => void;
}) {
  const markerRef = useCallback((ref: L.Marker | null) => {
    if (ref) ref.openPopup();
  }, []);

  const eventHandlers = {
    dragend(event: L.LeafletEvent) {
      const marker = event.target as L.Marker;
      const { lat, lng } = marker.getLatLng();
      onPositionChange([lat, lng]);
    },
  };

  return (
    <Marker
      ref={markerRef}
      draggable
      eventHandlers={eventHandlers}
      position={position}
    >
      <L.Popup>Property Location (drag to adjust)</L.Popup>
    </Marker>
  );
}

function ClickHandler({
  onMapClick,
}: {
  onMapClick: (pos: [number, number]) => void;
}) {
  useMapEvents({
    click(e) {
      onMapClick([e.latlng.lat, e.latlng.lng]);
    },
  });
  return null;
}

function FlyTo({
  center,
}: {
  center: [number, number];
}) {
  const map = useMap();
  map.flyTo(center, map.getZoom());
  return null;
}

export default function LocationPicker({
  isOpen,
  onClose,
  onConfirm,
  initialLocation,
}: LocationPickerProps) {
  const defaultPosition: [number, number] = initialLocation
    ? [initialLocation.latitude, initialLocation.longitude]
    : [33.5138, 36.2765]; // Default: Damascus

  const [position, setPosition] = useState<[number, number]>(defaultPosition);
  const [address, setAddress] = useState('');

  const handleMapClick = useCallback((pos: [number, number]) => {
    setPosition(pos);
  }, []);

  const handleConfirm = () => {
    onConfirm({
      latitude: position[0],
      longitude: position[1],
      address: address || undefined,
    });
    onClose();
  };

  const handleUseCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setPosition([pos.coords.latitude, pos.coords.longitude]);
        },
        () => {
          toast.error('Could not get your location. Please click on the map.');
        },
      );
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="bg-white rounded-2xl w-full max-w-3xl mx-4 max-h-[90vh] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900">Select Property Location</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-gray-100 transition-colors"
          >
            <XMarkIcon className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        {/* Map */}
        <div className="flex-1 min-h-[400px]">
          <MapContainer
            center={position}
            zoom={13}
            className="w-full h-full min-h-[400px]"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <ClickHandler onMapClick={handleMapClick} />
            <DraggableMarker position={position} onPositionChange={setPosition} />
            <FlyTo center={position} />
          </MapContainer>
        </div>

        {/* Bottom Controls */}
        <div className="px-6 py-4 border-t border-gray-200 space-y-3">
          <div className="flex items-center gap-3">
            <input
              type="text"
              placeholder="Address (optional)"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="flex-1 border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={handleUseCurrentLocation}
              className="px-4 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors whitespace-nowrap"
            >
              Current Location
            </button>
          </div>

          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">
              Lat: {position[0].toFixed(6)}, Lng: {position[1].toFixed(6)}
            </p>
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="px-6 py-2 text-sm text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirm}
                className="px-6 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Confirm Location
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
