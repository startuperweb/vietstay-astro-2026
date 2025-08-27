import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';
import { MapPin, User, LogOut, Settings, Phone, MessageCircle } from 'lucide-react';

const Header = () => {
  const [selectedCity, setSelectedCity] = useState('Da Nang');
  const { user, profile, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <header className="bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50 w-full border-b border-border/40">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-gradient-primary rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">VS</span>
          </div>
          <span className="text-xl font-bold text-foreground">VietStay</span>
        </Link>

        <nav className="hidden lg:flex items-center space-x-8">
          <Link to="/" className="text-foreground hover:text-primary transition-colors">
            Properties
          </Link>
          <div className="flex items-center space-x-2">
            <MapPin className="w-4 h-4 text-muted-foreground" />
            <Select value={selectedCity} onValueChange={setSelectedCity}>
              <SelectTrigger className="w-32 border-none shadow-none">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Da Nang">Da Nang</SelectItem>
                <SelectItem value="Hanoi">Hanoi</SelectItem>
                <SelectItem value="Ho Chi Minh City">Ho Chi Minh City</SelectItem>
                <SelectItem value="Hoi An">Hoi An</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          {/* Agency Contact */}
          <div className="flex items-center space-x-4 px-4 py-2 bg-muted/50 rounded-lg">
            <a
              href="https://wa.me/84123456789?text=Hi%20VietStay,%20I%20have%20a%20question%20about%20your%20properties"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-2 text-sm text-foreground hover:text-primary transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-green-600" />
              <span className="hidden xl:block">WhatsApp</span>
            </a>
            <a
              href="tel:+84123456789"
              className="flex items-center space-x-2 text-sm text-foreground hover:text-primary transition-colors"
            >
              <Phone className="w-4 h-4" />
              <span className="hidden xl:block">+84 123 456 789</span>
            </a>
          </div>
        </nav>

        <div className="flex items-center space-x-4">
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={profile?.avatar_url || ''} alt={profile?.full_name || ''} />
                    <AvatarFallback>
                      {profile?.full_name?.charAt(0) || user.email?.charAt(0) || 'U'}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuItem className="flex flex-col items-start">
                  <div className="text-sm font-medium">{profile?.full_name || 'User'}</div>
                  <div className="text-xs text-muted-foreground">{user.email}</div>
                </DropdownMenuItem>
                {!isAdmin && (
                  <DropdownMenuItem onClick={() => navigate('/dashboard')}>
                    <User className="mr-2 h-4 w-4" />
                    My Dashboard
                  </DropdownMenuItem>
                )}
                {isAdmin && (
                  <DropdownMenuItem onClick={() => navigate('/admin')}>
                    <Settings className="mr-2 h-4 w-4" />
                    Admin Dashboard
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={handleSignOut}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex items-center space-x-2">
              <Button variant="ghost" onClick={() => navigate('/auth')}>
                <User className="mr-2 h-4 w-4" />
                Sign In
              </Button>
              <Button onClick={() => navigate('/auth')}>
                Get Started
              </Button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;