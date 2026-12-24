"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { getCategory } from "@/lib/categories";

export type MapPoint = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  label?: string | null;
  date?: string | null;
  category?: string | null;
};

function pinIcon(color: string, active: boolean) {
  const size = active ? 30 : 22;
  return L.divIcon({
    className: "th-pin",
    html: `<span style="display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:999px 999px 999px 2px;transform:rotate(-45deg);background:${color};border:2px solid #fff;box-shadow:0 2px 6px rgba(15,23,42,.35)"><span style="width:${Math.round(size * 0.34)}px;height:${Math.round(size * 0.34)}px;border-radius:999px;background:#fff;opacity:.92"></span></span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size],
  });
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

/** Draws a small arrowhead at the midpoint of every trail segment so the route reads as a direction. */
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
              html: `<span style="display:block;width:0;height:0;border-left:8px solid #0d9488;border-top:5px solid transparent;border-bottom:5px solid transparent;transform:rotate(${angle}deg);opacity:.9"></span>`,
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
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  const trail = useMemo(
    () => points.map((p) => [p.latitude, p.longitude] as [number, number]),
    [points],
  );

  if (!ready) {
    return <div className="h-[320px] w-full animate-pulse rounded-xl bg-ink-100 sm:h-[420px]" aria-label="Kaart wordt geladen" />;
  }

  const center: [number, number] =
    points.length > 0 ? [points[0].latitude, points[0].longitude] : [35.0, 105.0];

  return (
    <div className="h-[320px] w-full overflow-hidden rounded-xl border border-ink-950/10 sm:h-[420px]">
      <MapContainer center={center} zoom={points.length > 1 ? 4 : 8} scrollWheelZoom className="h-full w-full">
        <TileLayer
          attribution='Tiles &copy; <a href="https://www.esri.com/">Esri</a>'
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}"
          maxZoom={19}
        />
        <FitBounds points={points} focusId={activeId ?? null} />
        {trail.length > 1 && (
          <Polyline
            positions={trail}
            pathOptions={{ color: "#0d9488", weight: 2.5, opacity: 0.55, dashArray: "6 8", lineCap: "round" }}
          />
        )}
        <TrailArrows points={points} />
        {points.map((p) => {
          const cat = getCategory(p.category);
          const color = cat ? `rgb(var(${cat.colorVar}))` : "#0d9488";
          return (
            <Marker
              key={p.id}
              position={[p.latitude, p.longitude]}
              icon={pinIcon(color, activeId === p.id)}
              eventHandlers={{
                click: () => onSelect?.(p.id),
              }}
            >
              <Popup>
                <strong>{p.name}</strong>
                {p.label && <div>{p.label}</div>}
                {p.date && <div>{p.date}</div>}
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
