'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';

export interface LeafletCampusMapProps {
  latitude: number | null;
  longitude: number | null;
  radiusMeters: number;
  flyToVersion: number;
  onSelectCoordinates: (lat: number, lng: number) => void;
}

const DEFAULT_CENTER: [number, number] = [20.5937, 78.9629];
const DEFAULT_ZOOM = 5;
const SELECTED_ZOOM = 16;

function createPinIcon() {
  return L.divIcon({
    className: 'facesync-map-pin',
    html: `<div style="
      width: 28px;
      height: 28px;
      background: #1664e8;
      border: 3px solid #ffffff;
      border-radius: 9999px;
      box-shadow: 0 3px 10px rgba(22, 100, 232, 0.45);
    "></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

export function LeafletCampusMap({
  latitude,
  longitude,
  radiusMeters,
  flyToVersion,
  onSelectCoordinates,
}: LeafletCampusMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);
  const lastFlyToVersionRef = useRef(0);
  const callbackRef = useRef(onSelectCoordinates);
  callbackRef.current = onSelectCoordinates;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) {
      return;
    }

    const initialCenter: [number, number] =
      latitude !== null && longitude !== null
        ? [latitude, longitude]
        : DEFAULT_CENTER;
    const initialZoom =
      latitude !== null && longitude !== null ? SELECTED_ZOOM : DEFAULT_ZOOM;

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: initialZoom,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    map.on('click', (event: L.LeafletMouseEvent) => {
      callbackRef.current(
        Number(event.latlng.lat.toFixed(6)),
        Number(event.latlng.lng.toFixed(6)),
      );
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      circleRef.current = null;
    };
    // Intentionally initialize map once on mount; marker/circle sync in separate effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep marker & geofence radius circle synchronized
  useEffect(() => {
    const map = mapRef.current;
    if (!map) {
      return;
    }

    if (latitude === null || longitude === null) {
      markerRef.current?.remove();
      markerRef.current = null;
      circleRef.current?.remove();
      circleRef.current = null;
      return;
    }

    const latlng: [number, number] = [latitude, longitude];

    if (!markerRef.current) {
      const marker = L.marker(latlng, {
        draggable: true,
        icon: createPinIcon(),
      }).addTo(map);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        callbackRef.current(
          Number(pos.lat.toFixed(6)),
          Number(pos.lng.toFixed(6)),
        );
      });

      markerRef.current = marker;
    } else {
      markerRef.current.setLatLng(latlng);
    }

    if (!circleRef.current) {
      circleRef.current = L.circle(latlng, {
        radius: radiusMeters,
        color: '#1664e8',
        fillColor: '#1664e8',
        fillOpacity: 0.16,
        weight: 2,
      }).addTo(map);
    } else {
      circleRef.current.setLatLng(latlng);
      circleRef.current.setRadius(radiusMeters);
    }
  }, [latitude, longitude, radiusMeters]);

  // Smoothly pan/zoom map when admin selects a search result or edits a location
  useEffect(() => {
    const map = mapRef.current;
    if (
      !map ||
      latitude === null ||
      longitude === null ||
      flyToVersion === 0 ||
      flyToVersion === lastFlyToVersionRef.current
    ) {
      return;
    }
    lastFlyToVersionRef.current = flyToVersion;
    map.flyTo([latitude, longitude], Math.max(map.getZoom(), SELECTED_ZOOM), {
      duration: 0.6,
    });
  }, [flyToVersion, latitude, longitude]);

  return (
    <div
      ref={containerRef}
      className="h-[440px] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100"
      aria-label="Interactive OpenStreetMap campus geofence map"
    />
  );
}
