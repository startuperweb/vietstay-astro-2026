import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, Save } from 'lucide-react';

export default function AdminSEOSettings() {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [data, setData] = useState({
    id: '',
    keywords: [] as string[],
    target_audience: '',
    brand_voice: '',
    additional_facts: ''
  });
  const [keywordsText, setKeywordsText] = useState('');

  useEffect(() => {
    fetchSEO();
  }, []);

  const fetchSEO = async () => {
    try {
      const { data: seoData, error } = await supabase.from('seo_knowledge').select('*').limit(1).single();
      if (error && error.code !== 'PGRST116') throw error; // PGRST116 is no rows
      if (seoData) {
        setData(seoData as any);
        setKeywordsText((seoData.keywords || []).join(', '));
      }
    } catch (e) {
      console.error('Failed to fetch SEO knowledge', e);
    }
  };

  const handleSave = async () => {
    setIsLoading(true);
    try {
      const keywordsArray = keywordsText.split(',').map(k => k.trim()).filter(Boolean);
      const updateData = {
        keywords: keywordsArray,
        target_audience: data.target_audience,
        brand_voice: data.brand_voice,
        additional_facts: data.additional_facts,
        updated_at: new Date().toISOString()
      };

      if (data.id) {
        const { error } = await supabase.from('seo_knowledge').update(updateData).eq('id', data.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('seo_knowledge').insert(updateData);
        if (error) throw error;
      }

      toast({ title: 'SEO Settings saved!' });
      fetchSEO();
    } catch (error: any) {
      toast({ title: 'Error saving', description: error.message, variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-end mb-8">
        <h2 className="font-headline text-2xl">SEO Knowledge Base</h2>
        <button 
          onClick={handleSave} 
          disabled={isLoading}
          className="text-[10px] font-label uppercase tracking-widest bg-primary text-primary-foreground px-8 py-3 hover:opacity-90 transition-all flex items-center gap-2 group"
        >
          {isLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <span className="material-symbols-outlined text-sm transition-transform group-hover:scale-110">save</span>}
          Save Strategy
        </button>
      </div>

      <Card className="border-none bg-card editorial-shadow overflow-hidden">
        <CardHeader className="p-10 border-b border-border/5">
          <CardTitle className="font-headline text-xl">Global Intelligence Context</CardTitle>
          <CardDescription className="text-[10px] font-label uppercase tracking-[0.2em] text-muted-foreground/40 mt-2 leading-relaxed">
            This knowledge base informs the AI core for generating editorial-grade metadata, refined search descriptions, and sophisticated URL architectures tailored to your specific market positioning.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-10 space-y-10">
          <div className="space-y-3">
            <Label className="text-[10px] font-label uppercase tracking-widest text-muted-foreground/60">Target Keywords</Label>
            <Input 
              value={keywordsText} 
              onChange={(e) => setKeywordsText(e.target.value)} 
              placeholder="e.g. luxury rentals, vietnam property, da nang apartments" 
              className="bg-transparent border-border/20 focus:border-primary/50 rounded-none h-12 font-label text-sm tracking-wide"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="space-y-3">
              <Label className="text-[10px] font-label uppercase tracking-widest text-muted-foreground/60">Market Demographic</Label>
              <Input 
                value={data.target_audience} 
                onChange={(e) => setData(prev => ({ ...prev, target_audience: e.target.value }))} 
                placeholder="e.g. Expats, Digital Nomads, Luxury Travelers" 
                className="bg-transparent border-border/20 focus:border-primary/50 rounded-none h-12 font-label text-sm tracking-wide"
              />
            </div>
            <div className="space-y-3">
              <Label className="text-[10px] font-label uppercase tracking-widest text-muted-foreground/60">Brand Narrative & Tone</Label>
              <Input 
                value={data.brand_voice} 
                onChange={(e) => setData(prev => ({ ...prev, brand_voice: e.target.value }))} 
                placeholder="e.g. Professional, Elegant, Exclusive" 
                className="bg-transparent border-border/20 focus:border-primary/50 rounded-none h-12 font-label text-sm tracking-wide"
              />
            </div>
          </div>
          <div className="space-y-3">
            <Label className="text-[10px] font-label uppercase tracking-widest text-muted-foreground/60">Proprietary Facts & Selling Points</Label>
            <Textarea 
              value={data.additional_facts} 
              onChange={(e) => setData(prev => ({ ...prev, additional_facts: e.target.value }))} 
              placeholder="e.g. VietStay provides personalized 24/7 concierge service for all bookings..."
              rows={6} 
              className="bg-transparent border-border/20 focus:border-primary/50 rounded-none font-label text-sm leading-relaxed resize-none"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
