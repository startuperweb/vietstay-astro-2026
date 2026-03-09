import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ExternalLink, Globe } from 'lucide-react';
import { cn } from '@/lib/utils';

interface GovernmentMapProps {
    className?: string;
}

const GovernmentMap: React.FC<GovernmentMapProps> = ({ className }) => {
    const originalUrl = "https://bando.danang.gov.vn/";
    const translatedUrl = "https://bando-danang-gov-vn.translate.goog/?_x_tr_sl=vi&_x_tr_tl=en";

    return (
        <Card className={cn("relative w-full aspect-[16/10] sm:aspect-[4/3] rounded-[40px] overflow-hidden border border-border shadow-2xl bg-[#f8fafc]", className)}>
            {/* The Map Portal Iframe in Vietnamese */}
            <iframe
                src={originalUrl}
                className="w-full h-full border-none"
                title="Da Nang Government Map Portal"
                allow="geolocation"
                sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
            />

            {/* Control Overlay */}
            <div className="absolute top-6 left-6 z-10 p-4 bg-white/90 backdrop-blur-md rounded-2xl border border-border max-w-[280px] shadow-lg animate-fade-in">
                <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                    <h4 className="text-foreground font-bold text-xs uppercase tracking-widest">Official City Portal</h4>
                </div>
                <p className="text-[10px] text-muted-foreground font-light leading-snug mb-4">
                    Direct geographical reference provided by Da Nang City Governance.
                </p>

                <div className="flex flex-col gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        className="w-full justify-start gap-2 text-[10px] h-8 border-primary/20 hover:bg-primary/5"
                        onClick={() => window.open(translatedUrl, '_blank')}
                    >
                        <Globe className="w-3 h-3 text-primary" />
                        Translate to English
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="w-full justify-start gap-2 text-[10px] h-8 text-muted-foreground"
                        onClick={() => window.open(originalUrl, '_blank')}
                    >
                        <ExternalLink className="w-3 h-3" />
                        Open Full Screen
                    </Button>
                </div>
            </div>
        </Card>
    );
};

export default GovernmentMap;
