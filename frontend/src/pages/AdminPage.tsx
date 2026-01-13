import { motion } from 'framer-motion';
import { Users, Shield, Activity, Settings } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function AdminPage() {
  const users = [
    { id: '1', name: 'Captain James Harbor', role: 'admin', gmtId: 'GMT-001-ADMIN', status: 'active' },
    { id: '2', name: 'Maria Santos', role: 'ship_operator', gmtId: 'GMT-002-SHIP', status: 'active' },
    { id: '3', name: 'Dr. Elena Wave', role: 'authority', gmtId: 'GMT-003-AUTH', status: 'active' },
    { id: '4', name: 'Prof. Ocean Blue', role: 'researcher', gmtId: 'GMT-004-RES', status: 'inactive' },
  ];

  return (
    <div className="p-6 lg:p-8 space-y-6">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
          <Shield className="w-8 h-8 text-primary" />
          Admin Panel
        </h1>
        <p className="text-muted-foreground mt-1">System management and user administration</p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card variant="stat">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-primary/10"><Users className="w-6 h-6 text-primary" /></div>
            <div><p className="text-2xl font-bold">{users.length}</p><p className="text-sm text-muted-foreground">Total Users</p></div>
          </CardContent>
        </Card>
        <Card variant="stat">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-success/10"><Activity className="w-6 h-6 text-success" /></div>
            <div><p className="text-2xl font-bold">{users.filter(u => u.status === 'active').length}</p><p className="text-sm text-muted-foreground">Active</p></div>
          </CardContent>
        </Card>
        <Card variant="stat">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-xl bg-accent/10"><Settings className="w-6 h-6 text-accent" /></div>
            <div><p className="text-2xl font-bold">12</p><p className="text-sm text-muted-foreground">API Calls Today</p></div>
          </CardContent>
        </Card>
      </div>

      <Card variant="ocean">
        <CardHeader>
          <CardTitle>User Management</CardTitle>
          <CardDescription>Manage system users and roles</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {users.map((user) => (
              <div key={user.id} className="p-4 rounded-xl border border-border bg-card flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full gradient-ocean flex items-center justify-center text-primary-foreground font-semibold">
                    {user.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-medium">{user.name}</p>
                    <p className="text-sm text-muted-foreground">{user.gmtId} • {user.role.replace('_', ' ')}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`px-2 py-1 rounded-full text-xs ${user.status === 'active' ? 'bg-success/20 text-success' : 'bg-muted text-muted-foreground'}`}>
                    {user.status}
                  </span>
                  <Button variant="ghost" size="sm">Edit</Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
