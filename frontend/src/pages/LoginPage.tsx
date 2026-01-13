import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Waves, Shield, Anchor, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import oceanHero from '@/assets/ocean-hero.jpg';

export default function LoginPage() {
  const [gmtId, setGmtId] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    const success = await login(gmtId, email, password);
    
    if (success) {
      toast({
        title: 'Welcome aboard!',
        description: 'Successfully authenticated with OSMAR.',
      });
      navigate('/dashboard');
    } else {
      toast({
        title: 'Authentication Failed',
        description: 'Invalid credentials. Please check your GMT-ID, email, and password.',
        variant: 'destructive',
      });
    }
    
    setIsLoading(false);
  };

  const demoCredentials = [
    { role: 'Admin', gmtId: 'GMT-001-ADMIN', email: 'admin@oceanguard.io' },
    { role: 'Ship Operator', gmtId: 'GMT-002-SHIP', email: 'operator@vessel.com' },
    { role: 'Port Authority', gmtId: 'GMT-003-AUTH', email: 'authority@port.gov' },
    { role: 'Environmental Agency', gmtId: 'GMT-004-ENV', email: 'monitor@epa.gov' },
  ];

  return (
    <div className="min-h-screen flex">
      {/* Left side - Hero */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <img 
          src={oceanHero} 
          alt="Ocean monitoring visualization" 
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 gradient-ocean opacity-80" />
        <div className="absolute inset-0 bg-gradient-to-t from-primary/90 via-transparent to-transparent" />
        
        <div className="relative z-10 flex flex-col justify-between p-12 text-primary-foreground">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 rounded-xl bg-primary-foreground/10 backdrop-blur-sm">
                <Shield className="w-8 h-8" />
              </div>
              <span className="text-2xl font-bold tracking-tight">OSMAR</span>
            </div>
            <p className="text-primary-foreground/80 text-sm">Oil Spill Monitoring using Advanced SAR Imagery</p>
          </motion.div>
          
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="space-y-6"
          >
            <h1 className="text-4xl xl:text-5xl font-bold leading-tight">
              Protecting Our Oceans<br />
              <span className="text-accent">One Detection at a Time</span>
            </h1>
            <p className="text-primary-foreground/80 text-lg max-w-md">
              AI-powered satellite monitoring for real-time oil spill detection and maritime route tracking.
            </p>
            
            <div className="flex gap-8 pt-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-primary-foreground/10 backdrop-blur-sm flex items-center justify-center">
                  <Waves className="w-6 h-6" />
                </div>
                <div>
                  <div className="font-semibold">Real-time</div>
                  <div className="text-sm text-primary-foreground/70">Monitoring</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-primary-foreground/10 backdrop-blur-sm flex items-center justify-center">
                  <Anchor className="w-6 h-6" />
                </div>
                <div>
                  <div className="font-semibold">47+ Ships</div>
                  <div className="text-sm text-primary-foreground/70">Tracked</div>
                </div>
              </div>
            </div>
          </motion.div>
          
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="text-primary-foreground/60 text-sm"
          >
            © 2024 Smart OSMAR. All rights reserved.
          </motion.div>
        </div>
      </div>
      
      {/* Right side - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-background">
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="w-full max-w-md space-y-8"
        >
          <div className="lg:hidden flex items-center gap-3 justify-center mb-8">
            <div className="p-2 rounded-xl gradient-ocean">
              <Shield className="w-6 h-6 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold">OSMAR</span>
          </div>
          
          <div className="text-center lg:text-left">
            <h2 className="text-3xl font-bold tracking-tight">Welcome Back</h2>
            <p className="text-muted-foreground mt-2">
              Sign in with your Global Maritime Tracking ID
            </p>
          </div>
          
          <Card variant="ocean" className="border-0 shadow-lg">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg">Secure Authentication</CardTitle>
              <CardDescription>Enter your credentials to access the dashboard</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="gmtId">GMT-ID</Label>
                  <Input
                    id="gmtId"
                    placeholder="GMT-XXX-XXXX"
                    value={gmtId}
                    onChange={(e) => setGmtId(e.target.value)}
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                
                <Button 
                  type="submit" 
                  variant="ocean" 
                  size="lg" 
                  className="w-full mt-6"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                      Authenticating...
                    </div>
                  ) : (
                    <>
                      Sign In <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
          
          <Card variant="glass" className="p-4">
            <p className="text-sm text-muted-foreground mb-3 font-medium">Demo Credentials (password: any 4+ chars)</p>
            <div className="grid grid-cols-2 gap-2">
              {demoCredentials.map((cred) => (
                <button
                  key={cred.gmtId}
                  type="button"
                  onClick={() => {
                    setGmtId(cred.gmtId);
                    setEmail(cred.email);
                    setPassword('demo');
                  }}
                  className="text-left p-2 rounded-lg hover:bg-secondary transition-colors"
                >
                  <div className="text-xs font-medium text-primary">{cred.role}</div>
                  <div className="text-xs text-muted-foreground truncate">{cred.gmtId}</div>
                </button>
              ))}
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
