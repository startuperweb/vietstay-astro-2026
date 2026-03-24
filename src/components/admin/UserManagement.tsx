import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { MessageCircle, Mail, Loader2, Globe } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { cn } from '@/lib/utils';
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
    <div className="space-y-10">
      <div className="flex justify-between items-end">
        <h2 className="font-headline text-2xl">User Management</h2>
        <p className="text-[10px] font-label uppercase tracking-widest text-muted-foreground/60">{users.length} REGISTERED MEMBERS</p>
      </div>

      <div className="bg-card editorial-shadow overflow-hidden">
        <div className="p-10 border-b border-border/5">
          <h3 className="font-headline text-xl">Exclusive Member Directory</h3>
          <p className="text-[10px] font-label uppercase tracking-[0.2em] text-muted-foreground/40 mt-1">Registry of active and inactive accounts</p>
        </div>
        <div className="p-0 overflow-x-auto">
          <Table className="border-none">
            <TableHeader className="bg-secondary/20">
              <TableRow className="hover:bg-transparent border-border/5">
                <TableHead className="text-[10px] font-label uppercase tracking-widest text-muted-foreground/60 py-6 pl-10">Member</TableHead>
                <TableHead className="text-[10px] font-label uppercase tracking-widest text-muted-foreground/60 py-6">Preferred Language</TableHead>
                <TableHead className="text-[10px] font-label uppercase tracking-widest text-muted-foreground/60 py-6">Tier</TableHead>
                <TableHead className="text-[10px] font-label uppercase tracking-widest text-muted-foreground/60 py-6">Registry Date</TableHead>
                <TableHead className="text-[10px] font-label uppercase tracking-widest text-muted-foreground/60 py-6 pr-10 text-right">Concierge Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((profile) => (
                <TableRow key={profile.id} className="border-border/5 hover:bg-secondary/10 transition-colors group">
                  <TableCell className="py-6 pl-10">
                    <div className="font-headline text-lg group-hover:text-primary transition-colors">{profile.full_name || 'Anonymous'}</div>
                    <div className="text-[10px] font-label tracking-widest text-muted-foreground/40 lowercase">{profile.email || 'no-email-provided'}</div>
                  </TableCell>
                  <TableCell className="py-6">
                    <div className="flex items-center gap-2 text-[10px] font-label uppercase tracking-widest text-muted-foreground/80">
                      <span className="material-symbols-outlined text-sm">translate</span>
                      {profile.preferred_language || 'English'}
                    </div>
                  </TableCell>
                  <TableCell className="py-6">
                    <span className={cn(
                      "text-[8px] font-label uppercase tracking-[0.2em] px-3 py-1 border",
                      profile.role === 'admin' ? "border-primary text-primary" : "border-muted-foreground/20 text-muted-foreground/60"
                    )}>
                      {profile.role || 'Member'}
                    </span>
                  </TableCell>
                  <TableCell className="py-6 text-[10px] font-label text-muted-foreground/60">
                    {format(new Date(profile.created_at), 'MM.dd.yyyy')}
                  </TableCell>
                  <TableCell className="py-6 pr-10 text-right">
                    <div className="flex items-center justify-end gap-2">
                        <button 
                            onClick={() => handleWhatsApp(profile.phone_number)}
                            className="p-2 text-muted-foreground/30 hover:text-[#25D366] transition-colors"
                            title="WhatsApp"
                        >
                            <span className="material-symbols-outlined">chat</span>
                        </button>
                        <button 
                            onClick={() => handleZalo(profile.phone_number)}
                            className="p-2 text-muted-foreground/30 hover:text-[#0068FF] transition-colors font-bold text-[10px]"
                            title="Zalo"
                        >
                            Z
                        </button>
                        <button 
                            onClick={() => handleEmail(profile.email)}
                            className="p-2 text-muted-foreground/30 hover:text-primary transition-colors"
                            title="Email"
                        >
                            <span className="material-symbols-outlined">mail</span>
                        </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
};

export default UserManagement;
