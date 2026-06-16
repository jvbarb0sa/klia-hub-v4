import { useEffect, useRef } from 'react';
import type { Project } from '@/types';
import { MapPin } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Unified marker style with ProjectLocationMap
const MARKER_COLOR = '#f97316';

function createMarkerIcon() {
  return L.divIcon({
    className: '',
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -32],
    html: `<div style="width:32px;height:32px;display:flex;align-items:center;justify-content:center;background:${MARKER_COLOR};border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:2px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.25);"><div style="transform:rotate(45deg);width:12px;height:12px;background:white;border-radius:50%;"></div></div>`,
  });
}

interface ProjectMapProps {
  projects: Project[];
  className?: string;
  height?: number;
  onProjectClick?: (projectId: string) => void;
}

export function ProjectMap({ projects, className = '', height = 320, onProjectClick }: ProjectMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  const geoProjects = projects.filter(p => p.latitude != null && p.longitude != null);

  useEffect(() => {
    if (!mapRef.current || geoProjects.length === 0) return;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const map = L.map(mapRef.current, {
      zoomControl: true,
      scrollWheelZoom: false,
      attributionControl: false,
    });

    L.tileLayer('https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
      attribution: '© Google Maps',
      subdomains: ['0', '1', '2', '3'],
      maxZoom: 20,
    }).addTo(map);

    const markers: L.LatLng[] = [];

    geoProjects.forEach(p => {
      const lat = p.latitude!;
      const lng = p.longitude!;
      const latlng = L.latLng(lat, lng);
      markers.push(latlng);

      const marker = L.marker(latlng, { icon: createMarkerIcon() }).addTo(map);

      const addressParts = [p.address, p.neighborhood, p.city, p.state].filter(Boolean);

      const statusMap: Record<string, { label: string; bg: string; fg: string }> = {
        active: { label: 'Ativa', bg: '#dcfce7', fg: '#166534' },
        risk: { label: 'Em risco', bg: '#fee2e2', fg: '#991b1b' },
        cooling: { label: 'Esfriando', bg: '#fef3c7', fg: '#92400e' },
        paused: { label: 'Pausada', bg: '#e2e8f0', fg: '#475569' },
        completed: { label: 'Concluída', bg: '#dbeafe', fg: '#1e40af' },
        lost: { label: 'Perdida', bg: '#f1f5f9', fg: '#64748b' },
      };
      const st = statusMap[p.status] || statusMap.active;
      const badgeHtml = `<span style="display:inline-block;padding:2px 8px;border-radius:999px;background:${st.bg};color:${st.fg};font-size:10px;font-weight:600;margin-left:6px;vertical-align:middle;">${st.label}</span>`;

      const popupHtml = `
        <div style="min-width:200px;font-family:inherit;">
          <div style="display:flex;align-items:center;flex-wrap:wrap;gap:2px;"><strong style="font-size:13px;">${p.name}</strong>${badgeHtml}</div>
          ${addressParts.length ? `<div style="font-size:12px;color:#64748b;margin-top:4px;">${addressParts.join(', ')}</div>` : ''}
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on('mouseover', () => marker.openPopup());

      if (onProjectClick) {
        marker.off('click');
        marker.on('click', () => {
          marker.closePopup();
          onProjectClick(p.id);
        });
      }
    });

    if (markers.length === 1) {
      map.setView(markers[0], 16);
    } else if (markers.length > 1) {
      const bounds = L.latLngBounds(markers);
      map.fitBounds(bounds, { padding: [30, 30] });
    }

    mapInstanceRef.current = map;

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [geoProjects.map(p => `${p.id}-${p.latitude}-${p.longitude}`).join(',')]);

  if (geoProjects.length === 0) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-secondary/30 border border-border rounded-[6px] ${className}`}
        style={{ height }}
      >
        <MapPin className="h-5 w-5 text-muted-foreground/30 mb-2" />
        <p className="text-[12px] text-muted-foreground">Nenhuma obra com localização cadastrada</p>
        <p className="text-[10px] text-muted-foreground/60 mt-0.5">Adicione o CEP ao criar uma obra</p>
      </div>
    );
  }

  return (
    <div className={`relative z-map isolate overflow-hidden rounded-[6px] border border-border ${className}`} style={{ height }}>
      <div ref={mapRef} className="relative z-map" style={{ width: '100%', height: '100%' }} />
    </div>
  );
}
