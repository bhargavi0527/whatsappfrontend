import React, { useState } from 'react';
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '@/lib/api';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const urlToken = searchParams.get('token') || '';
  const [token, setToken] = useState(urlToken);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      setIsLoading(false);
      return;
    }
    try {
      // Always use the token from the URL if present
      await api.post('/auth/reset-password', { token: urlToken || token, new_password: newPassword });
      navigate('/login');
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Something went wrong');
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
            Reset your password
          </p>
        </CardHeader>
        <CardContent className="pt-0">
          <form onSubmit={handleSubmit} className="space-y-6 mt-2">
              {/* Only show the token field if there is no token in the URL */}
              { !urlToken && (
                <div className="space-y-2">
                  <Label htmlFor="token" className="text-gray-700">Token</Label>
                  <Input
                    id="token"
                    type="text"
                    placeholder="Paste your reset token"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    required
                    disabled={isLoading}
                    className="rounded-lg border border-gray-200 focus:border-[#00b2bb] focus:ring-2 focus:ring-[#00b2bb]/20 transition"
                  />
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="new-password" className="text-gray-700">New Password</Label>
                <Input
                  id="new-password"
                  type="password"
                  placeholder="Enter your new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  disabled={isLoading}
                  className="rounded-lg border border-gray-200 focus:border-[#00b2bb] focus:ring-2 focus:ring-[#00b2bb]/20 transition"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-password" className="text-gray-700">Confirm New Password</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  placeholder="Re-enter your new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  disabled={isLoading}
                  className="rounded-lg border border-gray-200 focus:border-[#00b2bb] focus:ring-2 focus:ring-[#00b2bb]/20 transition"
                />
              </div>
              {error && <div className="text-red-600 text-sm text-center">{error}</div>}
              <Button
                type="submit"
                className="w-full rounded-lg bg-[#00b2bb] hover:bg-[#0097a1] text-white font-semibold text-lg py-2 transition"
                disabled={isLoading}
              >
                {isLoading ? 'Resetting...' : 'Reset Password'}
              </Button>
              <div className="text-center">
                <Button variant="link" type="button" onClick={() => navigate('/login')} className="text-[#00b2bb]">Back to Login</Button>
              </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
} 