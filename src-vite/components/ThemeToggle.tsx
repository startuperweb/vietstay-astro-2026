import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface ThemeToggleProps {
    isTransparentHeader?: boolean;
}

export function ThemeToggle({ isTransparentHeader = false }: ThemeToggleProps) {
    const { theme, setTheme } = useTheme();
    const [mounted, setMounted] = useState(false);

    // Avoid hydration mismatch by only rendering after mount
    useEffect(() => {
        setMounted(true);
    }, []);

    if (!mounted) {
        return (
            <Button variant="ghost" size="icon" className="w-10 h-10 rounded-full border border-white/30 bg-white/5">
                <Sun className="h-[1.2rem] w-[1.2rem] scale-100 transition-all" />
                <span className="sr-only">Toggle theme</span>
            </Button>
        );
    }

    return (
        <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            className={cn(
                "w-10 h-10 rounded-full border transition-all hover:scale-110",
                isTransparentHeader
                    ? "border-[#D4AF37]/50 bg-black/20 text-[#D4AF37] hover:bg-black/40 hover:text-[#D4AF37]"
                    : "border-primary/40 bg-primary/10 text-primary hover:bg-primary/20 hover:text-primary"
            )}
        >
            <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            <span className="sr-only">Toggle theme</span>
        </Button>
    );
};
