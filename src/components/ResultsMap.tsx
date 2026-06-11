import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import { cn } from '@/lib/utils';
import 'leaflet.markercluster';

interface Property {
  id: string;
  title: string;
  url_slug?: string | null;
  monthly_rent_vnd?: number;
  monthly_rent_usd?: number;
  latitude: number;
  longitude: number;
  property_images?: { image_url: string }[];
  address?: string;
  isPerfectMatch?: boolean;
  isFavorited?: boolean;
}

const formatPriceVND = (price: number) => {
  return price.toLocaleString('vi-VN') + ' VND';
};

interface ResultsMapProps {
  properties: Property[];
  onMarkerClick?: (id: string) => void;
  className?: string;
  initialCenter?: [number, number];
  initialZoom?: number;
  onMapChange?: (center: [number, number], zoom: number) => void;
}

const ResultsMap: React.FC<ResultsMapProps> = ({ properties, onMarkerClick, className, initialCenter, initialZoom, onMapChange }) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);
  const markerClusterGroup = useRef<any>(null);

  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;

    // Initialize map
    mapInstance.current = L.map(mapRef.current, {
      center: initialCenter || [16.0544, 108.2022], // Da Nang center as fallback
      zoom: initialZoom || 12,
      scrollWheelZoom: true,
    });

    // Add standard OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(mapInstance.current);

    // Initialize Marker Cluster Group
    // @ts-ignore - Leaflet.markercluster adds this to L
    markerClusterGroup.current = (L as any).markerClusterGroup({
      showCoverageOnHover: false,
      zoomToBoundsOnClick: true,
      spiderfyOnMaxZoom: true,
      chunkedLoading: true
    });

    mapInstance.current.addLayer(markerClusterGroup.current);

    // Setup map change listener
    mapInstance.current.on('moveend', () => {
      if (mapInstance.current && onMapChange) {
        const center = mapInstance.current.getCenter();
        const zoom = mapInstance.current.getZoom();
        onMapChange([center.lat, center.lng], zoom);
      }
    });

    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapInstance.current || !markerClusterGroup.current) return;

    // Clear existing markers
    markerClusterGroup.current.clearLayers();

    // Add markers for properties with valid coordinates
    const bounds = L.latLngBounds([]);
    let hasValidCoords = false;

    // Track coordinates to handle overlapping pins (jitter)
    const coordinateCounts = new Map<string, number>();

    properties.forEach((prop) => {
      if (prop.latitude && prop.longitude) {
        const coordKey = `${prop.latitude},${prop.longitude}`;
        const count = coordinateCounts.get(coordKey) || 0;
        coordinateCounts.set(coordKey, count + 1);

        // Add tiny jitter for overlapping markers
        let lat = Number(prop.latitude);
        let lng = Number(prop.longitude);
        if (count > 0) {
          lat += (Math.random() - 0.5) * 0.0001 * count;
          lng += (Math.random() - 0.5) * 0.0001 * count;
        }

        // Create custom pin icon per property to handle perfect match
        const customIcon = L.divIcon({
          html: `
            <div class="relative flex items-center justify-center">
              <div class="w-8 h-8 ${prop.isPerfectMatch ? 'bg-green-600 border-green-300 ring-4 ring-green-500/30' : 'bg-primary border-white'} rounded-full border-2 shadow-lg flex items-center justify-center animate-bounce-subtle">
                <svg class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"></path>
                </svg>
              </div>
              <div class="absolute -bottom-1 w-2 h-2 ${prop.isPerfectMatch ? 'bg-green-600 border-green-300' : 'bg-primary border-white'} rotate-45 border-r border-b"></div>
            </div>
          `,
          className: 'custom-marker',
          iconSize: [32, 32],
          iconAnchor: [16, 32],
          popupAnchor: [0, -32],
        });

        const marker = L.marker([lat, lng], { icon: customIcon });

        // Popup content - increased size and darkened title
        const formattedPrice = prop.monthly_rent_vnd ? formatPriceVND(prop.monthly_rent_vnd) :
          prop.monthly_rent_usd ? `$${prop.monthly_rent_usd}/mo` : 'Price on request';

        const popupContent = `
          <div class="p-0 min-w-[240px] font-sans relative">
            ${prop.isFavorited ? `
              <div class="absolute top-2 right-2 z-10 bg-white/90 rounded-full p-1 shadow-sm">
                <svg class="w-4 h-4 text-red-500 fill-current" viewBox="0 0 24 24">
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                </svg>
              </div>
            ` : ''}
            ${prop.property_images?.[0]?.image_url ? `
              <img src="${prop.property_images[0].image_url}" class="w-full h-32 object-cover rounded-t-lg mb-2" />
            ` : ''}
            <div class="px-3 pb-3">
              <h4 class="font-bold text-base leading-tight mb-1 text-[#0f172a]">${prop.title}</h4>
              ${prop.address ? `<p class="text-xs text-muted-foreground mb-2 flex items-center"><svg class="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>${prop.address}</p>` : ''}
              <p class="text-primary font-bold text-lg">${formattedPrice}</p>
              <button class="mt-3 w-full bg-primary text-white text-sm py-2 rounded-md font-medium hover:bg-primary/90 transition-all shadow-sm" onclick="window.dispatchEvent(new CustomEvent('viewProperty', { detail: '${prop.url_slug || prop.id}' }))">
                View Details
              </button>
            </div>
          </div>
        `;

        marker.bindPopup(popupContent, {
          className: 'custom-leaflet-popup',
          maxWidth: 300,
          minWidth: 260,
          closeButton: false,
          autoPan: true,
          autoPanPadding: [50, 50]
        });

        marker.on('click', (e) => {
          // Prevent the map click listener from firing
          L.DomEvent.stopPropagation(e);
          if (onMarkerClick) onMarkerClick(prop.id);
          // Manually open popup to ensure it works on first click
          marker.openPopup();
        });

        markerClusterGroup.current.addLayer(marker);
        bounds.extend([lat, lng]);
        hasValidCoords = true;
      }
    });

    // Fit bounds if we have markers AND we don't have an initial saved state
    // This allows the map to restore to the exact view the user had before clicking a property
    if (hasValidCoords && mapInstance.current && !initialCenter && !initialZoom) {
      mapInstance.current.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
    }

  }, [properties, onMarkerClick]);

  return (
    <div className={cn("w-full h-full rounded-xl overflow-hidden border border-border shadow-md relative z-0", className)}>
      <div ref={mapRef} className="w-full h-full" />

      {/* Custom Styles for Cluster and Popup */}
      <style dangerouslySetInnerHTML={{
        __html: `
        .leaflet-div-icon {
          background: transparent !important;
          border: none !important;
        }
        .marker-cluster-small, .marker-cluster-medium, .marker-cluster-large {
          background-color: rgba(197, 160, 101, 0.6) !important;
        }
        .marker-cluster-small div, .marker-cluster-medium div, .marker-cluster-large div {
          background-color: rgba(197, 160, 101, 1) !important;
          color: white !important;
          font-weight: bold;
        }
        .animate-bounce-subtle {
          animation: bounce-subtle 2s infinite;
        }
        @keyframes bounce-subtle {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-3px); }
        }
        .custom-leaflet-popup .leaflet-popup-content-wrapper {
          border-radius: 12px;
          padding: 0;
          overflow: hidden;
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
        }
        .custom-leaflet-popup .leaflet-popup-content {
          margin: 0;
          width: auto !important;
        }
        .leaflet-touch .leaflet-control-layers, .leaflet-touch .leaflet-bar {
          border: 1px solid rgba(0,0,0,0.1) !important;
          box-shadow: 0 4px 12px rgba(0,0,0,0.1) !important;
        }
      ` }} />
    </div>
  );
};

export default ResultsMap;
