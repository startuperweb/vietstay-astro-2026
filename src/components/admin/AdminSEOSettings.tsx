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
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-semibold">SEO Knowledge Base</h2>
        <Button onClick={handleSave} disabled={isLoading}>
          {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          Save Settings
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Global SEO Strategy Context</CardTitle>
          <CardDescription>
            This knowledge base helps the AI generate optimized SEO properties (Meta Title, Description, Slugs) based on your target audience and brand voice.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Target Keywords (comma-separated)</Label>
            <Input 
              value={keywordsText} 
              onChange={(e) => setKeywordsText(e.target.value)} 
              placeholder="e.g. luxury rentals, vietnam property, da nang apartments" 
            />
          </div>
          <div className="space-y-2">
            <Label>Target Audience</Label>
            <Input 
              value={data.target_audience} 
              onChange={(e) => setData(prev => ({ ...prev, target_audience: e.target.value }))} 
              placeholder="e.g. Expats, Digital Nomads, Luxury Travelers" 
            />
          </div>
          <div className="space-y-2">
            <Label>Brand Voice & Tone</Label>
            <Input 
              value={data.brand_voice} 
              onChange={(e) => setData(prev => ({ ...prev, brand_voice: e.target.value }))} 
              placeholder="e.g. Professional, Elegant, Exclusive" 
            />
          </div>
          <div className="space-y-2">
            <Label>Additional Facts & Selling Points</Label>
            <Textarea 
              value={data.additional_facts} 
              onChange={(e) => setData(prev => ({ ...prev, additional_facts: e.target.value }))} 
              placeholder="e.g. VietStay provides personalized 24/7 concierge service for all bookings..."
              rows={4} 
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
