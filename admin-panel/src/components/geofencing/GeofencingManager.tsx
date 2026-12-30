'use client';

import dynamic from 'next/dynamic';
import { useState, useTransition } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Crosshair,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Power,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import {
  deleteLocationAction,
  saveLocationAction,
  searchPlaceAction,
  toggleLocationActiveAction,
} from '@/app/(protected)/geofencing/actions';
import type {
  AttendanceLocationItem,
  GeocodeResult,
} from '@/lib/geofencing/types';

const LeafletCampusMap = dynamic(
  () =>
    import('./LeafletCampusMap').then(mod => ({
      default: mod.LeafletCampusMap,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[440px] w-full items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-sm text-slate-500">
        Loading interactive OpenStreetMap...
      </div>
    ),
  },
);

export interface GeofencingManagerProps {
  initialLocations: AttendanceLocationItem[];
}

export function GeofencingManager({
  initialLocations,
}: GeofencingManagerProps) {
  const [locations, setLocations] =
    useState<AttendanceLocationItem[]>(initialLocations);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [latInput, setLatInput] = useState('');
  const [lngInput, setLngInput] = useState('');
  const [radiusMeters, setRadiusMeters] = useState(150);
  const [isActive, setIsActive] = useState(true);
  const [flyToVersion, setFlyToVersion] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GeocodeResult[]>([]);
  const [isSearching, startSearch] = useTransition();
  const [isSaving, startSave] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  const parsedLat = latInput.trim() === '' ? null : Number(latInput);
  const parsedLng = lngInput.trim() === '' ? null : Number(lngInput);
  const validLat =
    parsedLat !== null &&
    Number.isFinite(parsedLat) &&
    parsedLat >= -90 &&
    parsedLat <= 90
      ? parsedLat
      : null;
  const validLng =
    parsedLng !== null &&
    Number.isFinite(parsedLng) &&
    parsedLng >= -180 &&
    parsedLng <= 180
      ? parsedLng
      : null;

  const activeLocations = locations.filter(loc => loc.isActive);

  const handleSelectMapCoords = (lat: number, lng: number) => {
    setLatInput(lat.toFixed(6));
    setLngInput(lng.toFixed(6));
    setFeedback(null);
  };

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setLatInput('');
    setLngInput('');
    setRadiusMeters(150);
    setIsActive(true);
    setSearchResults([]);
    setFeedback(null);
  };

  const handleEdit = (loc: AttendanceLocationItem) => {
    setEditingId(loc.id);
    setName(loc.name);
    setLatInput(loc.latitude.toFixed(6));
    setLngInput(loc.longitude.toFixed(6));
    setRadiusMeters(loc.radiusMeters);
    setIsActive(loc.isActive);
    setFlyToVersion(prev => prev + 1);
    setFeedback(null);
  };

  const handleUseCurrentBrowserLocation = () => {
    if (!navigator.geolocation) {
      setFeedback({
        tone: 'error',
        message: 'Browser geolocation is unavailable. Click directly on the map.',
      });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => {
        setLatInput(pos.coords.latitude.toFixed(6));
        setLngInput(pos.coords.longitude.toFixed(6));
        setFlyToVersion(prev => prev + 1);
        setFeedback({
          tone: 'success',
          message: 'Centered map on your browser location.',
        });
      },
      err => {
        setFeedback({
          tone: 'error',
          message: `Location error: ${err.message}. Click on the map or enter coordinates manually.`,
        });
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    setFeedback(null);
    startSearch(async () => {
      const res = await searchPlaceAction(searchQuery);
      if (!res.ok) {
        setSearchResults([]);
        setFeedback({
          tone: 'error',
          message: res.error || 'Place search failed.',
        });
        return;
      }
      setSearchResults(res.data ?? []);
      if ((res.data ?? []).length === 0) {
        setFeedback({
          tone: 'error',
          message: 'No matching places found on OpenStreetMap.',
        });
      }
    });
  };

  const handlePickSearchResult = (item: GeocodeResult) => {
    if (!name.trim()) {
      setName(item.displayName.split(',')[0].trim());
    }
    setLatInput(item.latitude.toFixed(6));
    setLngInput(item.longitude.toFixed(6));
    setFlyToVersion(prev => prev + 1);
    setSearchResults([]);
    setFeedback(null);
  };

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    setFeedback(null);

    if (validLat === null || validLng === null) {
      setFeedback({
        tone: 'error',
        message:
          'Select a campus point on the map or enter valid latitude/longitude values.',
      });
      return;
    }

    startSave(async () => {
      const res = await saveLocationAction({
        id: editingId,
        name,
        latitude: validLat,
        longitude: validLng,
        radiusMeters,
        isActive,
      });

      if (!res.ok || !res.data) {
        setFeedback({
          tone: 'error',
          message: res.error || 'Could not save attendance location.',
        });
        return;
      }

      const saved = res.data;
      setLocations(prev => {
        const exists = prev.some(loc => loc.id === saved.id);
        const next = exists
          ? prev.map(loc => (loc.id === saved.id ? saved : loc))
          : [saved, ...prev];
        return [...next].sort(
          (a, b) => Number(b.isActive) - Number(a.isActive),
        );
      });

      setFeedback({
        tone: 'success',
        message: editingId
          ? `Updated "${saved.name}" in Supabase (PostGIS geography(Point, 4326)).`
          : `Saved "${saved.name}" in Supabase (PostGIS geography(Point, 4326)).`,
      });
      setEditingId(saved.id);
    });
  };

  const handleToggleActive = async (loc: AttendanceLocationItem) => {
    setBusyId(loc.id);
    setFeedback(null);
    const nextActive = !loc.isActive;
    const res = await toggleLocationActiveAction(loc.id, nextActive);
    setBusyId(null);

    if (!res.ok) {
      setFeedback({
        tone: 'error',
        message: res.error || 'Could not update location status.',
      });
      return;
    }

    setLocations(prev =>
      prev
        .map(item =>
          item.id === loc.id ? { ...item, isActive: nextActive } : item,
        )
        .sort((a, b) => Number(b.isActive) - Number(a.isActive)),
    );
    if (editingId === loc.id) {
      setIsActive(nextActive);
    }
    setFeedback({
      tone: 'success',
      message: `"${loc.name}" is now ${nextActive ? 'Active' : 'Inactive'}.`,
    });
  };

  const handleDelete = async (loc: AttendanceLocationItem) => {
    if (!window.confirm(`Delete campus location "${loc.name}"?`)) {
      return;
    }
    setBusyId(loc.id);
    setFeedback(null);
    const res = await deleteLocationAction(loc.id);
    setBusyId(null);

    if (!res.ok) {
      setFeedback({
        tone: 'error',
        message: res.error || 'Could not delete location.',
      });
      return;
    }

    setLocations(prev => prev.filter(item => item.id !== loc.id));
    if (editingId === loc.id) {
      resetForm();
    }
    setFeedback({ tone: 'success', message: `Deleted "${loc.name}".` });
  };

  return (
    <div className="space-y-6">
      {/* Currently Active Location Banner */}
      <section className="rounded-2xl border border-blue-200 bg-[#edf4ff] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1664e8] text-white">
              <MapPin className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#1664e8]">
                Currently Active Attendance Location
              </p>
              {activeLocations.length === 0 ? (
                <p className="mt-0.5 text-sm font-medium text-slate-700">
                  No active geofence configured yet. Pick a campus on the map
                  below and save it to Supabase.
                </p>
              ) : (
                <p className="mt-0.5 text-sm font-semibold text-slate-900">
                  {activeLocations[0].name}{' '}
                  <span className="font-normal text-slate-600">
                    ({activeLocations[0].latitude.toFixed(6)},{' '}
                    {activeLocations[0].longitude.toFixed(6)} •{' '}
                    {activeLocations[0].radiusMeters}m radius)
                  </span>
                  {activeLocations.length > 1
                    ? ` +${activeLocations.length - 1} more active`
                    : ''}
                </p>
              )}
            </div>
          </div>

          <span className="rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-semibold text-[#1664e8]">
            Free Leaflet + OpenStreetMap
          </span>
        </div>
      </section>

      {feedback ? (
        <div
          role={feedback.tone === 'error' ? 'alert' : 'status'}
          className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm ${
            feedback.tone === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {feedback.tone === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      ) : null}

      {/* Map + Configuration Form */}
      <div className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-7">
          {/* Place Search Bar */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <form onSubmit={handleSearch} className="flex flex-wrap gap-2">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search campus name, city, or address (OpenStreetMap)..."
                  className="w-full rounded-xl border border-slate-200 bg-[#f4f8ff] py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1664e8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
              </div>
              <button
                type="submit"
                disabled={isSearching}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1664e8] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0f4ec0] disabled:opacity-60"
              >
                {isSearching ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                Search
              </button>
              <button
                type="button"
                onClick={handleUseCurrentBrowserLocation}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                title="Center on my current location"
              >
                <Crosshair className="h-4 w-4 text-[#1664e8]" />
                My Location
              </button>
            </form>

            {searchResults.length > 0 ? (
              <ul className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                {searchResults.map(item => (
                  <li key={item.placeId}>
                    <button
                      type="button"
                      onClick={() => handlePickSearchResult(item)}
                      className="flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left text-xs text-slate-700 transition hover:bg-[#edf4ff]"
                    >
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1664e8]" />
                      <span className="line-clamp-2">{item.displayName}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <LeafletCampusMap
            latitude={validLat}
            longitude={validLng}
            radiusMeters={radiusMeters}
            flyToVersion={flyToVersion}
            onSelectCoordinates={handleSelectMapCoords}
          />
          <p className="text-xs text-slate-500">
            Click anywhere on the map to drop a pin, or drag the blue pin to
            fine-tune exact campus coordinates. The circle shows the permitted
            attendance radius.
          </p>
        </div>

        {/* Form Card */}
        <form
          onSubmit={handleSave}
          className="h-fit space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs xl:col-span-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              {editingId ? 'Edit Attendance Location' : 'New Attendance Location'}
            </h2>
            {editingId ? (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" />
                New
              </button>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="location-name"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Location Name
            </label>
            <input
              id="location-name"
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Main Engineering Campus"
              required
              className="w-full rounded-xl border border-slate-200 bg-[#f4f8ff] px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1664e8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="lat-input"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Latitude
              </label>
              <input
                id="lat-input"
                type="number"
                step="any"
                value={latInput}
                onChange={e => setLatInput(e.target.value)}
                placeholder="Click map"
                required
                className="w-full rounded-xl border border-slate-200 bg-[#f4f8ff] px-3 py-2.5 font-mono text-sm text-slate-900 focus:border-[#1664e8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <div>
              <label
                htmlFor="lng-input"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Longitude
              </label>
              <input
                id="lng-input"
                type="number"
                step="any"
                value={lngInput}
                onChange={e => setLngInput(e.target.value)}
                placeholder="Click map"
                required
                className="w-full rounded-xl border border-slate-200 bg-[#f4f8ff] px-3 py-2.5 font-mono text-sm text-slate-900 focus:border-[#1664e8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="radius-input"
                className="text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Geofence Radius (metres)
              </label>
              <span className="font-mono text-xs font-bold text-[#1664e8]">
                {radiusMeters} m
              </span>
            </div>
            <input
              type="range"
              min={25}
              max={2000}
              step={25}
              value={Math.min(2000, Math.max(25, radiusMeters))}
              onChange={e => setRadiusMeters(Number(e.target.value))}
              className="mb-2 w-full accent-[#1664e8]"
            />
            <input
              id="radius-input"
              type="number"
              min={10}
              max={50000}
              value={radiusMeters}
              onChange={e => setRadiusMeters(Number(e.target.value) || 0)}
              className="w-full rounded-xl border border-slate-200 bg-[#f4f8ff] px-3.5 py-2 font-mono text-sm text-slate-900 focus:border-[#1664e8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
            <div>
              <p className="text-sm font-semibold text-slate-800">
                Active Location
              </p>
              <p className="text-xs text-slate-500">
                Available for Student App geofence verification
              </p>
            </div>
            <input
              type="checkbox"
              checked={isActive}
              onChange={e => setIsActive(e.target.checked)}
              className="h-4 w-4 accent-[#1664e8]"
            />
          </label>

          <button
            type="submit"
            disabled={isSaving}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1664e8] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#0f4ec0] disabled:opacity-60"
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {editingId ? 'Update Location in Supabase' : 'Save Location to Supabase'}
          </button>

          <p className="text-[11px] text-slate-500">
            Stored via PostGIS{' '}
            <code className="font-mono font-semibold text-slate-700">
              ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography
            </code>
            .
          </p>
        </form>
      </div>

      {/* Saved Locations Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">
            Saved Campus Locations ({locations.length})
          </h2>
          <p className="text-xs text-slate-500">
            Stored in Supabase{' '}
            <code className="font-mono text-slate-700">
              public.attendance_locations
            </code>
          </p>
        </div>

        {locations.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500">
            No attendance locations saved yet. Select a location on the map
            above and click Save Location to Supabase.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-3">Name</th>
                  <th className="px-6 py-3">Coordinates (Lat, Lng)</th>
                  <th className="px-6 py-3">Radius</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {locations.map(loc => {
                  const isBusy = busyId === loc.id;
                  return (
                    <tr key={loc.id} className="hover:bg-slate-50/60">
                      <td className="px-6 py-3.5 font-semibold text-slate-900">
                        {loc.name}
                      </td>
                      <td className="px-6 py-3.5 font-mono text-xs text-slate-700">
                        {loc.latitude.toFixed(6)}, {loc.longitude.toFixed(6)}
                      </td>
                      <td className="px-6 py-3.5 text-slate-700">
                        {loc.radiusMeters} m
                      </td>
                      <td className="px-6 py-3.5">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            loc.isActive
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-slate-200 bg-slate-50 text-slate-500'
                          }`}
                        >
                          {loc.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleEdit(loc)}
                            disabled={isBusy}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(loc)}
                            disabled={isBusy}
                            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-[#edf4ff] px-2.5 py-1.5 text-xs font-semibold text-[#1664e8] hover:bg-blue-100 disabled:opacity-50"
                          >
                            <Power className="h-3.5 w-3.5" />
                            {loc.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(loc)}
                            disabled={isBusy}
                            aria-label={`Delete ${loc.name}`}
                            className="inline-flex items-center rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-600 hover:bg-red-100 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
