import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Link } from 'react-router-dom';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await login(username, password);
    } catch (error) {
      // Error is handled in the AuthContext
    } finally {
      setIsLoading(false);
    }
  };

  return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#e6fafd] to-[#fafdfe] p-4">
        <Card className="w-full max-w-md rounded-2xl shadow-xl border-0 bg-white/90">
          <CardHeader className="text-center space-y-0 pb-0 pt-2">
            <img
              src="/logo.png"
              alt="Oliva Logo"
              className="h-40 object-contain m-0 p-0"
            />
            <p className="text-gray-600 text-base m-0 p-0">
              Sign in to your WhatsApp Business account
            </p>
          </CardHeader>

          <CardContent className="pt-0">
            <form onSubmit={handleLogin} className="space-y-6 mt-2">
              <div className="space-y-2">
                <Label htmlFor="username" className="text-gray-700">Username</Label>
                <Input
                    id="username"
                    type="text"
                    placeholder="johndoe"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    disabled={isLoading}
                    className="rounded-lg border border-gray-200 focus:border-[#00b2bb] focus:ring-2 focus:ring-[#00b2bb]/20 transition"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-gray-700">Password</Label>
                <Input
                    id="password"
                    type="password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    disabled={isLoading}
                    className="rounded-lg border border-gray-200 focus:border-[#00b2bb] focus:ring-2 focus:ring-[#00b2bb]/20 transition"
                />
              </div>
              <Button
                  type="submit"
                  className="w-full rounded-lg bg-[#00b2bb] hover:bg-[#0097a1] text-white font-semibold text-lg py-2 transition"
                  disabled={isLoading}
              >
                {isLoading ? 'Signing in...' : 'Sign In'}
              </Button>
              <div className="text-center">
                <Link to="/forgot-password" className="text-sm text-[#00b2bb] hover:underline">Forgot your password?</Link>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
  );
}
