import React from 'react';
import { ThemeProvider } from 'next-themes';
import { AuthProvider } from '@/hooks/useAuth';
import { Toaster } from '@/components/ui/sonner';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    React.useEffect(() => {
        console.log("AppProvider: MOUNTED");
    }, []);

    return (
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
            <AuthProvider>
                {children}
            </AuthProvider>
        </ThemeProvider>
    );
};

export const GlobalToaster = () => {
    return (
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
            <Toaster />
        </ThemeProvider>
    );
};
