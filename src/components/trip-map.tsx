"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { getCategory } from "@/lib/categories";
import { useLocale } from "./locale-provider";

export type MapPoint = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  label?: string | null;
  date?: string | null;
  category?: string | null;
};

type PointGroup = {
  key: string;
  points: MapPoint[];
  latitude: number;
  longitude: number;
};

function groupPoints(points: MapPoint[]): PointGroup[] {
  const buckets = new Map<string, MapPoint[]>();
  for (const p of points) {
    const key = `${p.latitude.toFixed(1)}:${p.longitude.toFixed(1)}`;
    const list = buckets.get(key) ?? [];
    list.push(p);
    buckets.set(key, list);
  }
  return [...buckets.entries()].map(([key, list]) => ({
    key,
    points: list,
    latitude: list.reduce((n, p) => n + p.latitude, 0) / list.length,
    longitude: list.reduce((n, p) => n + p.longitude, 0) / list.length,
  }));
}

function pinIcon(color: string, active: boolean, count: number) {
  const size = active ? 30 : 24;
  const badge =
    count > 1
      ? `<span style="position:absolute;top:-5px;right:-6px;min-width:16px;height:16px;padding:0 4px;display:flex;align-items:center;justify-content:center;border-radius:999px;background:#0f172a;color:#fff;font:600 10px/1 system-ui;border:1px solid #fff">${count}</span>`
      : "";
  return L.divIcon({
    className: "th-pin",
    html: `<span style="position:relative;display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:999px 999px 999px 2px;transform:rotate(-45deg);background:${color};border:2px solid #fff;box-shadow:0 2px 6px rgba(15,23,42,.35)"><span style="width:${Math.round(size * 0.34)}px;height:${Math.round(size * 0.34)}px;border-radius:999px;background:#fff;opacity:.92"></span>${badge}</span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size],
  });
}

function FocusWheelZoom() {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    map.scrollWheelZoom.disable();
    const enable = () => map.scrollWheelZoom.enable();
    const disable = () => map.scrollWheelZoom.disable();
    container.addEventListener("focus", enable);
    container.addEventListener("blur", disable);
    return () => {
      container.removeEventListener("focus", enable);
      container.removeEventListener("blur", disable);
    };
  }, [map]);
  return null;
}

function FitBounds({ points, focusId }: { points: MapPoint[]; focusId: string | null }) {
  const map = useMap();
  const lastFocus = useRef<string | null>(null);

  useEffect(() => {
    if (points.length === 0) return;
    if (points.length === 1) {
      map.setView([points[0].latitude, points[0].longitude], 9);
      return;
    }
    const bounds = L.latLngBounds(points.map((p) => [p.latitude, p.longitude] as [number, number]));
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 11 });
  }, [map, points]);

  useEffect(() => {
    if (!focusId || focusId === lastFocus.current) return;
    const point = points.find((p) => p.id === focusId);
    if (!point) return;
    lastFocus.current = focusId;
    map.flyTo([point.latitude, point.longitude], Math.max(map.getZoom(), 11), { duration: 0.8 });
  }, [map, points, focusId]);

  return null;
}

function TrailArrows({ points }: { points: MapPoint[] }) {
  const map = useMap();

  useEffect(() => {
    if (points.length < 2) return;
    const group = L.layerGroup().addTo(map);

    const draw = () => {
      group.clearLayers();
      for (let i = 0; i < points.length - 1; i++) {
        const a = map.latLngToLayerPoint([points[i].latitude, points[i].longitude]);
        const b = map.latLngToLayerPoint([points[i + 1].latitude, points[i + 1].longitude]);
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        if (Math.abs(dx) + Math.abs(dy) < 24) continue;
        const mid = L.point((a.x + b.x) / 2, (a.y + b.y) / 2);
        const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
        const latlng = map.layerPointToLatLng(mid);
        group.addLayer(
          L.marker(latlng, {
            interactive: false,
            icon: L.divIcon({
              className: "",
              html: `<span style="display:block;width:0;height:0;border-left:8px solid #0f766e;border-top:5px solid transparent;border-bottom:5px solid transparent;transform:rotate(${angle}deg);opacity:.9"></span>`,
              iconSize: [16, 16],
              iconAnchor: [8, 8],
            }),
          }),
        );
      }
    };

    draw();
    map.on("zoomend", draw);
    return () => {
      map.off("zoomend", draw);
      map.removeLayer(group);
    };
  }, [map, points]);

  return null;
}

export function TripMap({
  points,
  activeId,
  onSelect,
}: {
  points: MapPoint[];
  activeId?: string | null;
  onSelect?: (id: string) => void;
}) {
  const { t } = useLocale();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  const trail = useMemo(
    () => points.map((p) => [p.latitude, p.longitude] as [number, number]),
    [points],
  );
  const groups = useMemo(() => groupPoints(points), [points]);

  if (!ready) {
    return <div className="h-[320px] w-full animate-pulse rounded-xl bg-ink-100 sm:h-[420px]" aria-label="Kaart wordt geladen" />;
  }

  const center: [number, number] =
    points.length > 0 ? [points[0].latitude, points[0].longitude] : [35.0, 105.0];

  return (
    <div>
      <div className="h-[320px] w-full overflow-hidden rounded-xl border border-ink-950/10 sm:h-[420px]">
        <MapContainer center={center} zoom={points.length > 1 ? 4 : 8} scrollWheelZoom={false} className="h-full w-full">
          <TileLayer
            attribution='Tiles &copy; <a href="https://www.esri.com/">Esri</a>'
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}"
            maxZoom={19}
          />
          <FocusWheelZoom />
          <FitBounds points={points} focusId={activeId ?? null} />
          {trail.length > 1 && (
            <Polyline
              positions={trail}
              pathOptions={{ color: "#0f766e", weight: 2.5, opacity: 0.55, dashArray: "6 8", lineCap: "round" }}
            />
          )}
          <TrailArrows points={points} />
          {groups.map((group) => {
            const first = group.points[0];
            const cat = getCategory(first.category);
            const color = cat ? `rgb(var(${cat.colorVar}))` : "#0f766e";
            const title =
              group.points.length > 1
                ? `${first.name} (+${group.points.length - 1})`
                : first.name;
            return (
              <Marker
                key={group.key}
                position={[group.latitude, group.longitude]}
                icon={pinIcon(color, group.points.some((p) => p.id === activeId), group.points.length)}
                title={title}
                keyboard
                eventHandlers={
                  group.points.length === 1 ? { click: () => onSelect?.(first.id) } : undefined
                }
              >
                <Popup>
                  {group.points.length === 1 ? (
                    <>
                      <strong>{first.name}</strong>
                      {first.label && <div>{first.label}</div>}
                      {first.date && <div>{first.date}</div>}
                    </>
                  ) : (
                    <div className="space-y-1">
                      {group.points.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => onSelect?.(p.id)}
                          className="block text-left text-sm font-medium text-signal-deep underline-offset-2 hover:underline"
                        >
                          {p.name}
                          {p.date ? ` · ${p.date}` : ""}
                        </button>
                      ))}
                    </div>
                  )}
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>
      {points.length > 0 && (
        <details className="mt-3 rounded-xl border rule bg-surface p-3 text-sm">
          <summary className="cursor-pointer font-medium text-ink-700">
            {t("map.list")} ({points.length})
          </summary>
          <ul className="mt-2 grid gap-1 sm:grid-cols-2">
            {points.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => onSelect?.(p.id)}
                  className="w-full rounded px-2 py-1.5 text-left text-ink-700 hover:bg-ink-950/[0.05] hover:text-signal-deep"
                >
                  {p.name}
                  {p.label ? ` · ${p.label}` : ""}
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
