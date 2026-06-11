import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from '@/integrations/supabase/client';
import { MessageCircle, Mail, Loader2, Globe, Search, User, CreditCard, Building, History, CheckCircle } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Trash2, AlertTriangle } from 'lucide-react';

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
  const [filteredUsers, setFilteredUsers] = useState<UserProfile[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Overlay State
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [isOverlayOpen, setIsOverlayOpen] = useState(false);
  const [userInquiries, setUserInquiries] = useState<any[]>([]);
  const [userPayments, setUserPayments] = useState<any[]>([]);
  const [overlayLoading, setOverlayLoading] = useState(false);
  const [isPurging, setIsPurging] = useState(false);

  const { toast } = useToast();

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredUsers(users);
      return;
    }
    const lowerQuery = searchQuery.toLowerCase();
    setFilteredUsers(users.filter(u => 
      (u.full_name && u.full_name.toLowerCase().includes(lowerQuery)) ||
      (u.email && u.email.toLowerCase().includes(lowerQuery)) ||
      (u.phone_number && u.phone_number.includes(lowerQuery))
    ));
  }, [searchQuery, users]);

  const fetchUsers = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setUsers((data as unknown as UserProfile[]) || []);
      setFilteredUsers((data as unknown as UserProfile[]) || []);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast({ title: "Failed to load users", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const openUserOverlay = async (profile: UserProfile) => {
    setSelectedUser(profile);
    setIsOverlayOpen(true);
    setOverlayLoading(true);

    try {
      // Fetch Inquiries - match by user_id OR email for robustness
      const { data: inquiriesData, error: inqError } = await supabase
        .from('inquiries')
        .select(`
          id, status, created_at, message,
          property:properties(id, title, city)
        `)
        .or(`user_id.eq.${profile.user_id}${profile.email ? `,email.eq.${profile.email}` : ''}`)
        .order('created_at', { ascending: false });
      
      if (inqError) throw inqError;

      // Fetch Payments - match by user_id
      const { data: paymentsData, error: payError } = await supabase
        .from('payment_requests')
        .select(`
          id, amount_vnd, amount_usd, status, description, created_at
        `)
        .eq('user_id', profile.user_id)
        .order('created_at', { ascending: false });
      
      if (payError) throw payError;

      setUserInquiries(inquiriesData || []);
      setUserPayments(paymentsData || []);

    } catch (error) {
      console.error('Error fetching user details:', error);
      toast({ title: "Failed to load details", variant: "destructive" });
    } finally {
      setOverlayLoading(false);
    }
  };

  const handlePurgeUser = async () => {
    if (!selectedUser) return;
    
    setIsPurging(true);
    try {
      const { data, error } = await supabase.functions.invoke('purge-user-data', {
        body: { targetUserId: selectedUser.user_id }
      });

      if (error) throw error;

      toast({ 
        title: "User Purged", 
        description: "The user and all associated data (including rented property status) have been wiped.",
      });
      
      setIsOverlayOpen(false);
      fetchUsers();
    } catch (error: any) {
      console.error('Error purging user:', error);
      toast({ 
        title: "Purge Failed", 
        description: error.message || "Failed to delete user data.",
        variant: "destructive" 
      });
    } finally {
      setIsPurging(false);
    }
  };

  const handleWhatsApp = (phone: string | null, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!phone) {
      toast({ title: "No phone number available" });
      return;
    }
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    window.open(`https://wa.me/${cleanPhone}`, '_blank');
  };

  const handleEmail = (email: string | null, e?: React.MouseEvent) => {
    e?.stopPropagation();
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
    <div className="space-y-10 relative">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <h2 className="font-headline text-2xl">User Directory</h2>
          <p className="text-muted-foreground text-sm mt-1">Manage all registered members and view their lifecycle events.</p>
        </div>
        
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            type="text"
            placeholder="Search by name, email, or phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-12 bg-card border-border/20 shadow-sm"
          />
        </div>
      </div>

      <div className="bg-card editorial-shadow overflow-hidden">
        <div className="p-10 border-b border-border/5 flex justify-between items-center">
          <div>
            <h3 className="font-headline text-xl">Member Database</h3>
            <p className="text-[10px] font-label uppercase tracking-[0.2em] text-muted-foreground/40 mt-1">
              {filteredUsers.length} TOTAL USERS MATCHING
            </p>
          </div>
        </div>

        <Tabs defaultValue="members" className="w-full">
          <TabsList className="bg-transparent border-b border-border/10 w-full justify-start rounded-none px-10 pt-4 pb-0 h-auto gap-8">
            <TabsTrigger 
              value="members" 
              className="px-0 pb-4 bg-transparent border-none rounded-none data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary transition-all font-label uppercase tracking-widest text-[10px] h-auto relative"
            >
              Verified Members
              {filteredUsers.filter(u => u.role === 'tenant' || !u.role).length > 0 && (
                <span className="ml-2 bg-secondary text-secondary-foreground text-[8px] font-bold px-1.5 py-0.5 rounded-full">
                  {filteredUsers.filter(u => u.role === 'tenant' || !u.role).length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger 
              value="landlords" 
              className="px-0 pb-4 bg-transparent border-none rounded-none data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary transition-all font-label uppercase tracking-widest text-[10px] h-auto relative"
            >
              Landlords
              {filteredUsers.filter(u => u.role === 'landlord').length > 0 && (
                <span className="ml-2 bg-secondary text-secondary-foreground text-[8px] font-bold px-1.5 py-0.5 rounded-full">
                  {filteredUsers.filter(u => u.role === 'landlord').length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger 
              value="staff" 
              className="px-0 pb-4 bg-transparent border-none rounded-none data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary transition-all font-label uppercase tracking-widest text-[10px] h-auto relative"
            >
              Agency Staff
              {filteredUsers.filter(u => u.role === 'admin').length > 0 && (
                <span className="ml-2 bg-secondary text-secondary-foreground text-[8px] font-bold px-1.5 py-0.5 rounded-full">
                  {filteredUsers.filter(u => u.role === 'admin').length}
                </span>
              )}
            </TabsTrigger>
          </TabsList>

          {['members', 'landlords', 'staff'].map(tabRole => {
            const usersByRole = filteredUsers.filter(u => {
              if (tabRole === 'staff') return u.role === 'admin';
              if (tabRole === 'landlords') return u.role === 'landlord';
              return u.role === 'tenant' || !u.role;
            });

            return (
              <TabsContent key={tabRole} value={tabRole} className="m-0 p-0 border-none outline-none">
                <div className="p-0 overflow-x-auto">
                  <Table className="border-none">
                    <TableHeader className="bg-secondary/20">
                      <TableRow className="hover:bg-transparent border-border/5">
                        <TableHead className="text-[10px] font-label uppercase tracking-widest text-muted-foreground/60 py-6 pl-10">User</TableHead>
                        <TableHead className="text-[10px] font-label uppercase tracking-widest text-muted-foreground/60 py-6">Key Details</TableHead>
                        <TableHead className="text-[10px] font-label uppercase tracking-widest text-muted-foreground/60 py-6">Registry Date</TableHead>
                        <TableHead className="text-[10px] font-label uppercase tracking-widest text-muted-foreground/60 py-6 pr-10 text-right">Concierge Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {usersByRole.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={4} className="h-32 text-center text-muted-foreground font-label uppercase text-xs tracking-widest">
                            No {tabRole} found matching your search.
                          </TableCell>
                        </TableRow>
                      ) : (
                        usersByRole.map((profile) => (
                          <TableRow 
                            key={profile.id} 
                            className="border-border/5 hover:bg-secondary/10 transition-colors group cursor-pointer"
                            onClick={() => openUserOverlay(profile)}
                          >
                            <TableCell className="py-6 pl-10">
                              <div className="font-headline text-lg group-hover:text-primary transition-colors">{profile.full_name || 'Anonymous User'}</div>
                              <div className="text-[10px] font-label tracking-widest text-muted-foreground/40 lowercase mt-0.5">{profile.email || 'no-email-provided'}</div>
                            </TableCell>
                            <TableCell className="py-6">
                              <div className="flex flex-col gap-1.5 text-[10px] font-label uppercase tracking-widest text-muted-foreground/80">
                                <span className="flex items-center gap-2">
                                  <span className="material-symbols-outlined text-sm text-primary/60">translate</span>
                                  {profile.preferred_language || 'English'}
                                </span>
                                {profile.phone_number && (
                                  <span className="flex items-center gap-2">
                                    <span className="material-symbols-outlined text-sm text-primary/60">call</span>
                                    {profile.phone_number}
                                  </span>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="py-6 text-[10px] font-label text-muted-foreground/60">
                              {format(new Date(profile.created_at), 'MMM dd, yyyy')}
                            </TableCell>
                            <TableCell className="py-6 pr-10 text-right">
                              <div className="flex items-center justify-end gap-2">
                                  <button 
                                      onClick={(e) => handleWhatsApp(profile.phone_number, e)}
                                      className="p-2 bg-secondary text-muted-foreground/60 hover:text-white hover:bg-[#25D366] rounded-sm transition-all shadow-sm"
                                      title="WhatsApp"
                                  >
                                      <span className="material-symbols-outlined text-sm">chat</span>
                                  </button>
                                  <button 
                                      onClick={(e) => handleEmail(profile.email, e)}
                                      className="p-2 bg-secondary text-muted-foreground/60 hover:text-white hover:bg-primary rounded-sm transition-all shadow-sm"
                                      title="Email"
                                  >
                                      <span className="material-symbols-outlined text-sm">mail</span>
                                  </button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </TabsContent>
            );
          })}
        </Tabs>
      </div>

      {/* Unified User Detail Overlay (Sheet) */}
      <Sheet open={isOverlayOpen} onOpenChange={setIsOverlayOpen}>
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto bg-background/95 backdrop-blur-xl border-l border-border/20 p-0 sm:p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>User Detail View</SheetTitle>
            <SheetDescription>Detailed view of user profile, inquiries, and payment history.</SheetDescription>
          </SheetHeader>
          {selectedUser && (
            <div className="relative">
              {/* Header Profile Section */}
              <div className="p-8 bg-card border-b border-border/10 grid grid-cols-1 md:grid-cols-2 gap-6 pt-12 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-5">
                  <User className="w-32 h-32" />
                </div>
                <div>
                  <h2 className="font-headline text-3xl mb-1 text-foreground">{selectedUser.full_name || 'Anonymous User'}</h2>
                  <p className="text-[10px] font-label uppercase tracking-widest text-muted-foreground">{selectedUser.role || 'Member'}</p>
                  
                  <div className="mt-6 flex gap-3">
                    <Button onClick={() => handleWhatsApp(selectedUser.phone_number)} size="sm" className="bg-[#25D366] hover:bg-[#25D366]/90 text-white font-label tracking-widest text-[9px] uppercase">
                      <span className="material-symbols-outlined text-sm mr-2">chat</span> WhatsApp
                    </Button>
                    <Button onClick={() => handleEmail(selectedUser.email)} variant="outline" size="sm" className="font-label tracking-widest text-[9px] uppercase">
                      <Mail className="w-4 h-4 mr-2" /> Email
                    </Button>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <p className="text-[8px] font-label uppercase tracking-widest text-muted-foreground/60 mb-1">Email Space</p>
                    <p className="font-mono text-xs">{selectedUser.email || '--'}</p>
                  </div>
                  <div>
                    <p className="text-[8px] font-label uppercase tracking-widest text-muted-foreground/60 mb-1">Phone Record</p>
                    <p className="font-mono text-xs">{selectedUser.phone_number || '--'}</p>
                  </div>
                  <div>
                    <p className="text-[8px] font-label uppercase tracking-widest text-muted-foreground/60 mb-1">First Registered</p>
                    <p className="font-mono text-xs">{format(new Date(selectedUser.created_at), 'PPP')}</p>
                  </div>
                </div>

              </div>

              {/* Dangerous Zone */}
              <div className="border-t border-b border-red-500/10 flex items-center justify-between bg-red-500/5 px-8 py-5">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-red-500/10 rounded-full">
                    <AlertTriangle className="w-5 h-5 text-red-500" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-red-600">Danger Zone</p>
                    <p className="text-[9px] text-red-500/80 font-label mt-0.5">Purging will permanently wipe all history and reset rented properties.</p>
                  </div>
                </div>
                
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button 
                      variant="destructive" 
                      size="sm" 
                      className="font-label tracking-widest text-[10px] uppercase h-9 px-6 shadow-sm"
                      disabled={isPurging}
                    >
                      {isPurging ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Trash2 className="w-4 h-4 mr-2" />}
                      Purge Account
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent className="bg-card border-border/10 rounded-none editorial-shadow sm:max-w-xl">
                    <AlertDialogHeader>
                      <AlertDialogTitle className="font-headline text-2xl text-red-600 flex items-center gap-3">
                        <AlertTriangle className="w-6 h-6" />
                        Absolute Purge Confirmation
                      </AlertDialogTitle>
                      <AlertDialogDescription className="text-sm font-label leading-relaxed py-4 text-left">
                        This action <span className="font-bold text-foreground">CANNOT be undone</span>. 
                        You are about to permanently delete <span className="font-bold text-foreground">{selectedUser?.full_name || selectedUser?.email}</span> and:
                        <ul className="list-disc pl-5 mt-4 space-y-2 text-red-500/80">
                          <li>All related Inquiry records and history</li>
                          <li>All Payment requests and receipts</li>
                          <li>All internal Audit Logs and events</li>
                          <li><span className="font-bold underline">Reset ANY Properties</span> currently marked as Rented to this user back to "Available".</li>
                        </ul>
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="pt-6 border-t border-border/5">
                      <AlertDialogCancel className="font-label uppercase tracking-widest text-[10px] rounded-none">Cancel</AlertDialogCancel>
                      <AlertDialogAction 
                        onClick={handlePurgeUser}
                        className="font-label uppercase tracking-widest text-[10px] rounded-none bg-red-600 hover:bg-red-700 text-white"
                      >
                        Confirm & Purge Everything
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>

              {/* Sub-Tabs: Inquiries & Payments */}
              <div className="p-8 flex-1">
                {overlayLoading ? (
                  <div className="flex justify-center items-center h-40">
                    <Loader2 className="w-8 h-8 text-primary animate-spin" />
                  </div>
                ) : (
                  <Tabs defaultValue="inquiries" className="w-full">
                    <TabsList className="bg-transparent border-b border-border/10 w-full justify-start rounded-none p-0 h-auto mb-8 gap-8">
                      <TabsTrigger 
                        value="inquiries" 
                        className="px-0 pb-4 bg-transparent border-none rounded-none data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary transition-all font-label uppercase tracking-widest text-[10px] h-auto relative"
                      >
                        Inquiry History ({userInquiries.length})
                      </TabsTrigger>
                      <TabsTrigger 
                        value="payments" 
                        className="px-0 pb-4 bg-transparent border-none rounded-none data-[state=active]:bg-transparent data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary transition-all font-label uppercase tracking-widest text-[10px] h-auto relative"
                      >
                        Payment Ledger ({userPayments.length})
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent value="inquiries" className="mt-0 outline-none space-y-4">
                      {!userInquiries || userInquiries.length === 0 ? (
                        <p className="text-center py-10 text-xs italic text-muted-foreground">No inquiries on record.</p>
                      ) : (
                        userInquiries.map(inq => (
                          <div key={inq.id} className="border border-border/20 p-5 rounded-md relative flex flex-col gap-3 group bg-card hover:border-primary/50 transition-colors">
                            <div className="flex justify-between items-start">
                              <div>
                                <h4 className="font-headline text-lg group-hover:text-primary transition-colors">{inq.property?.title || 'Unknown Property'}</h4>
                                <p className="text-[10px] font-label uppercase tracking-widest text-muted-foreground mt-1">
                                  {inq.message?.includes('BOOKING REQUEST') ? 'Booking Request' : 'Viewing Request'} • {format(new Date(inq.created_at), 'MM/dd')}
                                </p>
                              </div>
                              <Badge variant={inq.status === 'rented' ? 'default' : inq.status === 'declined' ? 'destructive' : 'secondary'} className="uppercase text-[8px] tracking-widest">
                                {inq.status === 'new' ? 'Needs Action' : inq.status === 'rented' ? 'Deal Won' : inq.status}
                              </Badge>
                            </div>
                            <div className="text-sm bg-secondary/30 p-3 italic line-clamp-2">
                              {inq.message?.replace('CONCIERGE BOOKING REQUEST', '').replace('[BOOKING REQUEST]', '').replace('VIEWING REQUEST', '').replace('[VIEWING REQUEST]', '').trim() || 'No message provided.'}
                            </div>
                          </div>
                        ))
                      )}
                    </TabsContent>

                    <TabsContent value="payments" className="mt-0 outline-none space-y-4">
                      {!userPayments || userPayments.length === 0 ? (
                        <p className="text-center py-10 text-xs italic text-muted-foreground">No payment requests on record.</p>
                      ) : (
                        userPayments.map(pay => (
                          <div key={pay.id} className="border border-border/20 p-5 rounded-md relative flex flex-col gap-3 group bg-card hover:border-primary/50 transition-colors">
                            <div className="flex justify-between items-start">
                              <div className="flex items-center gap-3">
                                <div className={cn(
                                  "p-2 rounded-full",
                                  pay.status === 'paid' ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700" 
                                )}>
                                  <CreditCard className="w-4 h-4" />
                                </div>
                                <div>
                                  <h4 className="font-headline text-lg">₫{(pay.amount_vnd || 0).toLocaleString()}</h4>
                                  <p className="text-[10px] font-label uppercase tracking-widest text-muted-foreground mt-1">
                                    {pay.description || 'Service Fee'} • {format(new Date(pay.created_at), 'MM/dd')}
                                  </p>
                                </div>
                              </div>
                              <Badge variant={pay.status === 'paid' ? 'default' : pay.status === 'pending_verification' ? 'destructive' : 'secondary'} className="uppercase text-[8px] tracking-widest">
                                {pay.status.replace('_', ' ')}
                              </Badge>
                            </div>
                          </div>
                        ))
                      )}
                    </TabsContent>
                  </Tabs>
                )}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default UserManagement;
