import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { MessageCircle, Mail, Loader2, Globe } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { format } from 'date-fns';

interface UserProfile {
  id: string;
  user_id: string;
  full_name: string | null;
  email: string | null;
  phone_number: string | null;
  role: string | null;
  preferred_language: string | null;
  created_at: string;
}

const UserManagement = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      // NOTE: For 'email' and 'preferred_language' to resolve cleanly, ensure the SQL migration runs.
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setUsers(data as unknown as UserProfile[] || []);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast({ title: "Failed to load users", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleWhatsApp = (phone: string | null) => {
    if (!phone) {
      toast({ title: "No phone number available" });
      return;
    }
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    window.open(`https://wa.me/${cleanPhone}`, '_blank');
  };

  const handleZalo = (phone: string | null) => {
    if (!phone) {
      toast({ title: "No phone number available" });
      return;
    }
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    window.open(`https://zalo.me/${cleanPhone}`, '_blank');
  };

  const handleEmail = (email: string | null) => {
    if (!email) {
      toast({ title: "No email available" });
      return;
    }
    window.open(`mailto:${email}`, '_blank');
  };

  if (loading) {
    return (
      <div className="flex justify-center p-8">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-semibold">User Management</h2>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Registered Users</CardTitle>
          <CardDescription>View and contact registered users</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Language</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((profile) => (
                  <TableRow key={profile.id}>
                    <TableCell>
                      <div className="font-medium">{profile.full_name || 'Anonymous'}</div>
                      <div className="text-sm text-muted-foreground">{profile.email || 'No email'}</div>
                    </TableCell>
                    <TableCell>
                      {profile.phone_number || <span className="text-muted-foreground text-sm">Not provided</span>}
                    </TableCell>
                    <TableCell>
                      {profile.preferred_language ? (
                        <div className="flex items-center gap-1 text-sm">
                          <Globe className="w-3 h-3 text-muted-foreground" />
                          {profile.preferred_language}
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-sm">English</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={profile.role === 'admin' ? "destructive" : "secondary"}>
                        {profile.role || 'tenant'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {format(new Date(profile.created_at), 'MMM dd, yyyy')}
                    </TableCell>
                    <TableCell className="text-right space-x-2 whitespace-nowrap">
                      <Button variant="outline" size="sm" onClick={() => handleWhatsApp(profile.phone_number)} className="border-green-500/50 text-green-600 hover:bg-green-50">
                        <MessageCircle className="w-4 h-4 mr-1" />
                        WA
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleZalo(profile.phone_number)} className="border-blue-500/50 text-blue-600 hover:bg-blue-50">
                        Zalo
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleEmail(profile.email)}>
                        <Mail className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default UserManagement;
