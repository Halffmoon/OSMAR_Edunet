import { useState } from "react";
import { motion } from "framer-motion";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
} from "react-leaflet";
import L from "leaflet";

import { staticShipRoutes } from "@/data/staticShipRoutes";
import shipMarker from "@/assets/sailing-boat.png";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Ship, Info, Map } from "lucide-react";

import "leaflet/dist/leaflet.css";

// ----------------------
// CUSTOM SHIP ICON (VITE SAFE)
// ----------------------
const shipIcon = new L.Icon({
  iconUrl: shipMarker,
  iconSize: [36, 36],
  iconAnchor: [18, 18],
  popupAnchor: [0, -18],
});

export default function LiveMapPage() {
  const [activeRouteId, setActiveRouteId] = useState<string | null>(null);

  return (
    <div className="p-6 lg:p-8 space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-bold flex items-center gap-3">
          <Map className="w-8 h-8 text-primary" />
          Ship Route Monitoring
        </h1>
        <p className="text-muted-foreground mt-1">
          Static visualization of major maritime shipping corridors
        </p>
      </motion.div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        {/* MAP */}
        <div className="xl:col-span-3">
          <Card variant="ocean" className="overflow-hidden">
            <div className="relative h-[600px]">
              <MapContainer
                center={[20, 60]}
                zoom={3}
                style={{ height: "100%", width: "100%" }}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution="© OpenStreetMap contributors"
                />

                {/* STATIC SHIP ROUTES */}
                {staticShipRoutes.map((route) => {
                  const isActive = route.id === activeRouteId;
                  const midIndex = Math.floor(
                    route.coordinates.length / 2
                  );
                  const midPoint = route.coordinates[midIndex];

                  return (
                    <div key={route.id}>
                      {/* Route Line */}
                      <Polyline
                        positions={route.coordinates}
                        pathOptions={{
                          color: "#0ea5e9",
                          weight: isActive ? 6 : 3,
                          opacity: 0.85,
                          dashArray: "6 6",
                        }}
                        eventHandlers={{
                          mouseover: () => setActiveRouteId(route.id),
                          mouseout: () => setActiveRouteId(null),
                        }}
                      >
                        <Popup>
                          <strong>{route.name}</strong>
                          <br />
                          Static Shipping Corridor
                        </Popup>
                      </Polyline>

                      {/* SHIP MARKER (FIXED) */}
                      <Marker position={midPoint} icon={shipIcon}>
                        <Popup>
                          <strong>{route.name}</strong>
                          <br />
                          Simulated vessel position
                        </Popup>
                      </Marker>
                    </div>
                  );
                })}
              </MapContainer>
            </div>
          </Card>
        </div>

        {/* INFO PANEL */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Ship className="w-5 h-5 text-accent" />
                Shipping Corridors
              </CardTitle>
            </CardHeader>

            <CardContent className="space-y-2">
              {staticShipRoutes.map((route) => (
                <div
                  key={route.id}
                  className={`p-3 rounded-lg transition-colors ${
                    activeRouteId === route.id
                      ? "bg-accent/20"
                      : "bg-secondary/50"
                  }`}
                >
                  <p className="font-medium text-sm">{route.name}</p>
                  <p className="text-xs text-muted-foreground">
                    Static maritime route
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card variant="glass">
            <CardContent className="p-4 text-center text-muted-foreground">
              <Info className="w-8 h-8 mx-auto mb-2 text-primary/50" />
              <p className="text-sm">
                These routes represent predefined global shipping corridors used
                for contextual analysis.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
