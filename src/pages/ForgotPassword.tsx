import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNavigate } from 'react-router-dom';
import { api } from '@/lib/api';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      await api.post('/auth/forgot-password', { identifier: email });
      setSubmitted(true);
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
            Forgot your password?
          </p>
        </CardHeader>
        <CardContent className="pt-0">
          {submitted ? (
            <div className="text-center text-green-600 py-8">
              If an account exists for <b>{email}</b>, you will receive password reset instructions shortly.
              <br />
              <Button className="mt-6" onClick={() => navigate('/login')}>Back to Login</Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6 mt-2">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-gray-700">Email or Username</Label>
                <Input
                  id="email"
                  type="text"
                  placeholder="Enter your email or username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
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
                {isLoading ? 'Sending...' : 'Send Reset Link'}
              </Button>
              <div className="text-center">
                <Button variant="link" type="button" onClick={() => navigate('/login')} className="text-[#00b2bb]">Back to Login</Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
} 