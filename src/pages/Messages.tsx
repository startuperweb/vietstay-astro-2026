import React from 'react';
import { useAuth } from '@/hooks/useAuth';
import MessageCenter from '@/components/MessageCenter';
import { Navigate } from 'react-router-dom';

const Messages: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <main className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Messages</h1>
            <p className="text-muted-foreground">
              Communicate with property owners and tenants
            </p>
          </div>

          <MessageCenter />
        </div>
      </div>
    </main>
  );
};

export default Messages;