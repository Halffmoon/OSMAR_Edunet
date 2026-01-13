  import { motion } from 'framer-motion';
  import {
    BarChart3,
    TrendingUp,
    Image,
    Layers,
    Droplet,
    Satellite,
    Gauge
  } from 'lucide-react';
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
  import { Button } from '@/components/ui/button';
  import { mockSpills, getSeverityColor, getSeverityBg } from '@/data/mockData';

  export default function DetectionResultsPage() {
    return (
      <div className="p-6 lg:p-8 space-y-6">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
            <BarChart3 className="w-8 h-8 text-primary" />
            Detection Results & Analysis
          </h1>
          <p className="text-muted-foreground mt-1">
            Detailed AI detection results with satellite imagery
          </p>
        </motion.div>

        {/* Summary Stats */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-4 gap-4"
        >
          <Card variant="stat">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 rounded-xl bg-primary/10">
                <Droplet className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{mockSpills.length}</p>
                <p className="text-sm text-muted-foreground">Total Detections</p>
              </div>
            </CardContent>
          </Card>
          <Card variant="stat">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 rounded-xl bg-destructive/10">
                <Gauge className="w-6 h-6 text-destructive" />
              </div>
              <div>
                <p className="text-2xl font-bold">{mockSpills.filter(s => s.severity === 'high').length}</p>
                <p className="text-sm text-muted-foreground">High Severity</p>
              </div>
            </CardContent>
          </Card>
          <Card variant="stat">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 rounded-xl bg-accent/10">
                <TrendingUp className="w-6 h-6 text-accent" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {(mockSpills.reduce((acc, s) => acc + s.confidence, 0) / mockSpills.length).toFixed(1)}%
                </p>
                <p className="text-sm text-muted-foreground">Avg Confidence</p>
              </div>
            </CardContent>
          </Card>
          <Card variant="stat">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 rounded-xl bg-secondary">
                <Satellite className="w-6 h-6 text-foreground" />
              </div>
              <div>
                <p className="text-2xl font-bold">3</p>
                <p className="text-sm text-muted-foreground">Satellite Sources</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Detection Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="space-y-6"
        >
          {mockSpills.map((spill, index) => (
            <Card key={spill.id} variant="ocean" className="overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-3">
                {/* Satellite Image Placeholder */}
                <div className="relative bg-gradient-to-br from-primary/20 to-accent/20 min-h-[300px] flex items-center justify-center">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center text-muted-foreground">
                      <Image className="w-16 h-16 mx-auto mb-4 opacity-50" />
                      <p className="text-sm font-medium">Satellite Imagery</p>
                      <p className="text-xs">{spill.satelliteSource}</p>
                    </div>
                  </div>
                  <div className="absolute top-4 left-4">
                    <span className={`px-3 py-1.5 rounded-full text-sm font-medium ${
                      spill.severity === 'high' 
                        ? 'bg-destructive text-destructive-foreground'
                        : spill.severity === 'medium'
                        ? 'bg-warning text-warning-foreground'
                        : 'bg-success text-success-foreground'
                    }`}>
                      {spill.severity.toUpperCase()} SEVERITY
                    </span>
                  </div>
                </div>

                {/* Detection Details */}
                <div className="lg:col-span-2 p-6">
                  <div className="flex items-start justify-between mb-6">
                    <div>
                      <h3 className="text-xl font-bold">Detection #{spill.id}</h3>
                      <p className="text-muted-foreground">
                        {new Date(spill.detectedAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-3xl font-bold text-gradient">{spill.confidence.toFixed(1)}%</p>
                      <p className="text-sm text-muted-foreground">Confidence</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                    <div className="p-3 rounded-xl bg-secondary/50">
                      <p className="text-xs text-muted-foreground mb-1">Latitude</p>
                      <p className="font-semibold">{spill.latitude.toFixed(4)}°</p>
                    </div>
                    <div className="p-3 rounded-xl bg-secondary/50">
                      <p className="text-xs text-muted-foreground mb-1">Longitude</p>
                      <p className="font-semibold">{spill.longitude.toFixed(4)}°</p>
                    </div>
                    <div className="p-3 rounded-xl bg-secondary/50">
                      <p className="text-xs text-muted-foreground mb-1">Area</p>
                      <p className="font-semibold">{spill.area} sq km</p>
                    </div>
                    <div className="p-3 rounded-xl bg-secondary/50">
                      <p className="text-xs text-muted-foreground mb-1">Status</p>
                      <p className="font-semibold capitalize">{spill.status.replace('_', ' ')}</p>
                    </div>
                  </div>

                  {/* Color Legend */}
                  <div className="p-4 rounded-xl bg-muted/50 mb-6">
                    <p className="text-sm font-medium mb-3">Detection Classes</p>
                    <div className="flex flex-wrap gap-4">
                      <div className="flex items-center gap-2">
                        <span className="w-4 h-4 rounded bg-destructive"></span>
                        <span className="text-sm">Oil Spill</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-4 h-4 rounded bg-warning"></span>
                        <span className="text-sm">Ship/Metal</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-4 h-4 rounded bg-primary"></span>
                        <span className="text-sm">Normal Water</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <Button variant="ocean">
                      <Layers className="w-4 h-4 mr-2" />
                      View Full Analysis
                    </Button>
                    <Button variant="outline">
                      Download Report
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </motion.div>
      </div>
    );
  }
