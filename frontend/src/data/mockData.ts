import { Ship, AlertTriangle, MapPin, Activity } from 'lucide-react';

export interface OilSpill {
  id: string;
  latitude: number;
  longitude: number;
  area: number; // sq km
  severity: 'low' | 'medium' | 'high';
  confidence: number;
  detectedAt: Date;
  satelliteSource: string;
  gmtId?: string;
  status: 'new' | 'viewed' | 'action_taken';
}

export interface ShipRoute {
  id: string;
  gmtId: string;
  shipName: string;
  coordinates: [number, number][];
  status: 'active' | 'completed' | 'monitoring';
}

export interface Alert {
  id: string;
  type: 'oil_spill' | 'metal_object' | 'system';
  title: string;
  description: string;
  severity: 'info' | 'warning' | 'critical';
  timestamp: Date;
  location?: { lat: number; lng: number };
  acknowledged: boolean;
  gmtId?: string;
}

// Mock data
export const mockSpills: OilSpill[] = [
  {
    id: 'spill-001',
    latitude: 25.7617,
    longitude: -80.1918,
    area: 2.5,
    severity: 'high',
    confidence: 94.5,
    detectedAt: new Date(Date.now() - 3600000),
    satelliteSource: 'Sentinel-1A',
    gmtId: 'GMT-002-SHIP',
    status: 'new',
  },
  {
    id: 'spill-002',
    latitude: 28.5383,
    longitude: -81.3792,
    area: 0.8,
    severity: 'medium',
    confidence: 87.2,
    detectedAt: new Date(Date.now() - 7200000),
    satelliteSource: 'Sentinel-1B',
    status: 'viewed',
  },
  {
    id: 'spill-003',
    latitude: 26.1224,
    longitude: -80.1373,
    area: 0.3,
    severity: 'low',
    confidence: 72.1,
    detectedAt: new Date(Date.now() - 86400000),
    satelliteSource: 'Radarsat-2',
    status: 'action_taken',
  },
];

export const mockRoutes: ShipRoute[] = [
  {
    id: 'route-001',
    gmtId: 'GMT-002-SHIP',
    shipName: 'MV Ocean Voyager',
    coordinates: [
      [-80.1918, 25.7617],
      [-80.5, 26.2],
      [-81.0, 26.8],
      [-81.3792, 27.5],
    ],
    status: 'active',
  },
  {
    id: 'route-002',
    gmtId: 'GMT-005-CARGO',
    shipName: 'SS Atlantic Star',
    coordinates: [
      [-79.8, 25.0],
      [-80.0, 25.5],
      [-80.2, 26.0],
    ],
    status: 'monitoring',
  },
];

export const mockAlerts: Alert[] = [
  {
    id: 'alert-001',
    type: 'oil_spill',
    title: 'Critical Oil Spill Detected',
    description: 'High severity oil spill detected near Florida coast. Estimated area: 2.5 sq km.',
    severity: 'critical',
    timestamp: new Date(Date.now() - 1800000),
    location: { lat: 25.7617, lng: -80.1918 },
    acknowledged: false,
    gmtId: 'GMT-002-SHIP',
  },
  {
    id: 'alert-002',
    type: 'metal_object',
    title: 'Unidentified Metal Object',
    description: 'Metal object detected in shipping lane. Investigation recommended.',
    severity: 'warning',
    timestamp: new Date(Date.now() - 3600000),
    location: { lat: 26.5, lng: -80.5 },
    acknowledged: true,
  },
  {
    id: 'alert-003',
    type: 'oil_spill',
    title: 'Medium Severity Spill',
    description: 'Oil spill detected with medium severity. Monitoring in progress.',
    severity: 'warning',
    timestamp: new Date(Date.now() - 7200000),
    location: { lat: 28.5383, lng: -81.3792 },
    acknowledged: true,
  },
];

export const dashboardStats = {
  totalShips: 47,
  activeRoutes: 12,
  spillAlerts: 3,
  monitoringStatus: 'Live' as const,
};

export function getSeverityColor(severity: string): string {
  switch (severity) {
    case 'high':
    case 'critical':
      return 'text-destructive';
    case 'medium':
    case 'warning':
      return 'text-warning';
    case 'low':
    case 'info':
      return 'text-success';
    default:
      return 'text-muted-foreground';
  }
}

export function getSeverityBg(severity: string): string {
  switch (severity) {
    case 'high':
    case 'critical':
      return 'bg-destructive/10 border-destructive/30';
    case 'medium':
    case 'warning':
      return 'bg-warning/10 border-warning/30';
    case 'low':
    case 'info':
      return 'bg-success/10 border-success/30';
    default:
      return 'bg-muted';
  }
}
