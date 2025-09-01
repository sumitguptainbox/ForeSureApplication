import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Bell, User } from "lucide-react";
import foreSureLogo from "@assets/Gemini_Generated_Image_ifw4e9ifw4e9ifw4_1756705607091.png";

export function Header() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const logoutMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/auth/logout", {});
      return response.json();
    },
    onSuccess: () => {
      queryClient.clear();
      setLocation("/login");
      toast({
        title: "Logged out",
        description: "You have been successfully logged out.",
      });
    },
  });

  return (
    <header className="bg-card border-b border-border shadow-sm" data-testid="header-navigation">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo and Brand */}
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-3">
              <img 
                src={foreSureLogo} 
                alt="ForeSure Logo" 
                className="h-10 w-auto"
                data-testid="img-foresure-logo"
              />
              <span className="text-sm text-muted-foreground hidden sm:block">
                Confident, validated forecasting
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center space-x-8">
            <a 
              href="#dashboard" 
              className="text-foreground hover:text-primary transition-colors duration-200 font-medium"
              data-testid="link-dashboard"
            >
              Dashboard
            </a>
            <a 
              href="#validation" 
              className="text-foreground hover:text-primary transition-colors duration-200 font-medium"
              data-testid="link-validation"
            >
              Validation
            </a>
            <a 
              href="#reports" 
              className="text-foreground hover:text-primary transition-colors duration-200 font-medium"
              data-testid="link-reports"
            >
              Reports
            </a>
            <a 
              href="#analytics" 
              className="text-foreground hover:text-primary transition-colors duration-200 font-medium"
              data-testid="link-analytics"
            >
              Analytics
            </a>
          </nav>

          {/* User Menu */}
          <div className="flex items-center space-x-4">
            <Button 
              variant="ghost" 
              size="icon"
              className="text-muted-foreground hover:text-foreground"
              data-testid="button-notifications"
            >
              <Bell className="h-5 w-5" />
            </Button>
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-medium">
                <User className="h-4 w-4" />
              </div>
              <span className="text-sm font-medium hidden sm:block" data-testid="text-username">
                Admin User
              </span>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => logoutMutation.mutate()}
                disabled={logoutMutation.isPending}
                data-testid="button-logout"
              >
                Logout
              </Button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
