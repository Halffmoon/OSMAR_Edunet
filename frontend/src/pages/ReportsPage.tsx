import { motion } from 'framer-motion';
import { 
  FileText, 
  Download, 
  Calendar, 
  Filter,
  Ship,
  FileDown
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { mockSpills } from '@/data/mockData';
import { useState } from 'react';

export default function ReportsPage() {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [gmtIdFilter, setGmtIdFilter] = useState('');

  const reports = [
    { id: 'RPT-001', title: 'Weekly Spill Summary', date: '2024-01-15', type: 'summary', size: '2.4 MB' },
    { id: 'RPT-002', title: 'High Severity Incident Report', date: '2024-01-14', type: 'incident', size: '5.1 MB' },
    { id: 'RPT-003', title: 'Monthly Environmental Impact', date: '2024-01-01', type: 'impact', size: '8.2 MB' },
    { id: 'RPT-004', title: 'Route Analysis GMT-002-SHIP', date: '2024-01-10', type: 'route', size: '3.7 MB' },
  ];

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <FileText className="w-8 h-8 text-primary" />
          Reports & Downloads
        </h1>
        <p className="text-muted-foreground mt-1">
          Generate and download official records and analysis reports
        </p>
      </motion.div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Report Generator */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card variant="ocean">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Filter className="w-5 h-5" />
                Generate Report
              </CardTitle>
              <CardDescription>
                Create custom reports with filters
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Date Range</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Input 
                    type="date" 
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                  <Input 
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="gmtId">GMT-ID Filter</Label>
                <Input 
                  id="gmtId"
                  placeholder="e.g., GMT-002-SHIP"
                  value={gmtIdFilter}
                  onChange={(e) => setGmtIdFilter(e.target.value)}
                />
              </div>

              <div className="space-y-3 pt-2">
                <Button variant="ocean" className="w-full">
                  <Download className="w-4 h-4 mr-2" />
                  Generate PDF Report
                </Button>
                <Button variant="outline" className="w-full">
                  <FileDown className="w-4 h-4 mr-2" />
                  Export Satellite Images
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Available Reports */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="xl:col-span-2"
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Available Reports
              </CardTitle>
              <CardDescription>
                Previously generated reports ready for download
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {reports.map((report, index) => (
                  <motion.div
                    key={report.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 * index }}
                    className="p-4 rounded-xl border border-border bg-card hover:shadow-md transition-all flex items-center justify-between"
                  >
                    <div className="flex items-center gap-4">
                      <div className="p-3 rounded-lg bg-primary/10">
                        <FileText className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">{report.title}</p>
                        <div className="flex items-center gap-3 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {report.date}
                          </span>
                          <span>{report.size}</span>
                        </div>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm">
                      <Download className="w-4 h-4" />
                    </Button>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Recent Detections for Reports */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <Card variant="glass">
          <CardHeader>
            <CardTitle>Quick Export: Recent Detections</CardTitle>
            <CardDescription>
              Export individual detection records
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {mockSpills.map((spill) => (
                <div key={spill.id} className="p-4 rounded-xl bg-secondary/50 border border-border">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">{spill.id}</span>
                    <span className={`px-2 py-1 rounded-full text-xs capitalize ${
                      spill.severity === 'high' 
                        ? 'bg-destructive/20 text-destructive'
                        : spill.severity === 'medium'
                        ? 'bg-warning/20 text-warning'
                        : 'bg-success/20 text-success'
                    }`}>
                      {spill.severity}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">
                    {new Date(spill.detectedAt).toLocaleDateString()}
                  </p>
                  <Button variant="secondary" size="sm" className="w-full">
                    <Download className="w-4 h-4 mr-2" />
                    Export
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
