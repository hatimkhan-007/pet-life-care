import { useEffect } from "react";
import L from "leaflet";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

const icon = L.icon({ iconUrl: markerIcon, iconRetinaUrl: markerIcon2x, shadowUrl: markerShadow, iconSize: [25, 41], iconAnchor: [12, 41] });

function Recenter({ lat, lng, zoom }: { lat: number; lng: number; zoom: number }) { const m = useMap(); useEffect(() => { m.setView([lat, lng], zoom); }, [lat, lng, zoom, m]); return null; }
function ClickToMove({ onChange }: { onChange: (lat: number, lng: number) => void }) { useMapEvents({ click: (e) => onChange(e.latlng.lat, e.latlng.lng) }); return null; }

/** OpenStreetMap tiles via Leaflet. Public use is read-only; admin passes onChange to drag/click the marker. */
export function ClinicMap({ lat, lng, zoom, label, onChange, height = 320 }: { lat: number; lng: number; zoom: number; label: string; onChange?: (lat: number, lng: number) => void; height?: number }) {
  return (
    <MapContainer center={[lat, lng]} zoom={zoom} scrollWheelZoom={!!onChange} style={{ height }} aria-label={`Map showing ${label}`}>
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Marker position={[lat, lng]} icon={icon} draggable={!!onChange} eventHandlers={onChange ? { dragend: (e) => { const p = (e.target as L.Marker).getLatLng(); onChange(p.lat, p.lng); } } : undefined} />
      <Recenter lat={lat} lng={lng} zoom={zoom} />
      {onChange && <ClickToMove onChange={onChange} />}
    </MapContainer>
  );
}
