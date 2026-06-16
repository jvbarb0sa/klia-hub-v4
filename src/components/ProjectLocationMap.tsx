import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin } from 'lucide-react';
import type { Project } from '@/types';

interface Props {
  project: Project;
  height?: number;
}

export function ProjectLocationMap({ project, height = 280 }: Props) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapRef.current || project.latitude == null || project.longitude == null) return;
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const map = L.map(mapRef.current, { zoomControl: true, scrollWheelZoom: false }).setView(
      [project.latitude, project.longitude], 16
    );
    mapInstanceRef.current = map;

    L.tileLayer('https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
      attribution: '© Google Maps',
      subdomains: ['0', '1', '2', '3'],
      maxZoom: 20,
    }).addTo(map);

    const color = '#f97316';
    const icon = L.divIcon({
      className: '',
      iconSize: [32, 32],
      iconAnchor: [16, 32],
      popupAnchor: [0, -32],
      html: `<div style="width:32px;height:32px;display:flex;align-items:center;justify-content:center;background:${color};border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:2px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.25);"><div style="transform:rotate(45deg);width:12px;height:12px;background:white;border-radius:50%;"></div></div>`,
    });

    const addressParts = [project.address, project.neighborhood, project.city, project.state].filter(Boolean);
    const lat = project.latitude;
    const lng = project.longitude;
    const query = encodeURIComponent(addressParts.length ? addressParts.join(', ') : `${lat},${lng}`);
    const isApple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
    const gmapsUrl = `https://www.google.com/maps/search/?api=1&query=${query}`;
    const amapsUrl = `https://maps.apple.com/?q=${query}&ll=${lat},${lng}`;

    const popupHtml = `
      <div style="min-width:200px;font-family:inherit;">
        <strong style="font-size:13px;">${project.name}</strong>
        ${addressParts.length ? `<div style="font-size:12px;color:#64748b;margin-top:4px;">${addressParts.join(', ')}</div>` : ''}
        <div style="display:flex;gap:6px;margin-top:10px;">
          <a href="${gmapsUrl}" target="_blank" rel="noopener noreferrer" style="flex:1;text-align:center;padding:6px 10px;background:#10b981;color:white;border-radius:6px;font-size:11px;font-weight:600;text-decoration:none;">Google Maps</a>
          ${isApple ? `<a href="${amapsUrl}" target="_blank" rel="noopener noreferrer" style="flex:1;text-align:center;padding:6px 10px;background:#0f172a;color:white;border-radius:6px;font-size:11px;font-weight:600;text-decoration:none;">Apple Maps</a>` : ''}
        </div>
      </div>
    `;

    L.marker([lat, lng], { icon })
      .addTo(map)
      .bindPopup(popupHtml)
      .openPopup();

    return () => { map.remove(); mapInstanceRef.current = null; };
  }, [project.id, project.latitude, project.longitude]);

  if (project.latitude == null || project.longitude == null) return null;

  return (
    <div className="relative z-map isolate bg-card border border-border overflow-hidden" style={{ borderRadius: 6 }}>
      <div className="flex items-center gap-2 px-4 py-3 border-b border-border">
        <MapPin className="h-4 w-4 text-muted-foreground" />
        <span className="text-[12px] font-semibold uppercase tracking-wider text-muted-foreground">Localização da Obra</span>
        {project.address && (
          <span className="ml-auto text-[12px] text-muted-foreground truncate">
            {[project.address, project.city, project.state].filter(Boolean).join(', ')}
          </span>
        )}
      </div>
      <div ref={mapRef} className="relative z-map" style={{ height, width: '100%' }} />
    </div>
  );
}
