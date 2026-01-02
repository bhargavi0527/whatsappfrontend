import React from 'react';
import {
  MessageSquare,
  Users,
  Settings,
  BarChart3,
  Building2,
  User,
  FileSpreadsheet,
  FileText,
  Send,
  Users2,
  FileCheck,
  Building,
  Shield,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar";

import { NavMain } from "@/components/NavMain";
import { NavUser } from "@/components/NavUser";
import { useAuth } from '@/contexts/AuthContext';
import { useLocation } from 'react-router-dom';

interface NavItem {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
  isActive?: boolean;
  badge?: number;
  items?: {
    title: string;
    url: string;
  }[];
}

// Navigation data structure
const navData = {
  navMain: [
    {
      title: "Dashboard",
      url: "/dashboard",
      icon: BarChart3,
      items: [
        {
          title: "Overview",
          url: "/dashboard",
        },
        {
          title: "Analytics",
          url: "/analytics",
        }
      ],
    },
    {
      title: "Analytics",
      url: "/analytics",
      icon: BarChart3,
    },
    {
      title: "Campaigns",
      url: "/clients",
      icon: Send,
      items: [
        {
          title: "All Campaigns",
          url: "/clients",
        },
        {
          title: "Create Campaign",
          url: "/create/campaign",
        },
        {
          title: "Campaign Reports",
          url: "/campaign/reports",
        },
        {
          title: "Campaign Recipients",
          url: "/campaign/recipients",
        },
        {
          title: "Campaign Logs",
          url: "/campaign/logs",
        }
      ],
    },
    {
      title: "Campaign Reports",
      url: "/campaign/reports",
      icon: FileSpreadsheet,
    },
    {
      title: "Conversations",
      url: "/conversations",
      icon: MessageSquare,
      badge: 12,
      items: [
        {
          title: "Active Chats",
          url: "/conversations",
        },
        {
          title: "Archived",
          url: "/conversations/archived",
        }
      ],
    },
    {
      title: "Customers",
      url: "/customerdetails",
      icon: User,
    },
    {
      title: "Logs",
      url: "/logs",
      icon: FileText,
    },
    {
      title: "Settings",
      url: "/settings",
      icon: Settings,
      items: [
        {
          title: "General",
          url: "/settings",
        },
        {
          title: "Team",
          url: "/settings/team",
        }
      ],
    },
  ],
  projects: [
    {
      name: "Sales Team",
      url: "/teams/sales",
      icon: Building2,
    },
    {
      name: "Support Team",
      url: "/teams/support",
      icon: User,
    }
  ],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { user } = useAuth();
  const location = useLocation();

  const userData = user ? {
    name: `${user.first_name} ${user.last_name}`,
    email: user.email,
    avatar: "/placeholder.svg",
    role: user.role || "Agent",
    phone_number: user.phone_number
  } : null;

  // Check if user is Super Admin
  const isSuperAdmin = user?.role === 'SUPER_ADMIN' || user?.role_obj?.name === 'SUPER_ADMIN';
  const isOrgAdmin = user?.role === 'ORG_ADMIN' || user?.role_obj?.name === 'ORG_ADMIN';
  const isAgent = user?.role === 'AGENT' || user?.role_obj?.name === 'AGENT';

  // Filter navigation items based on user role
  // Agents can only see Conversations and Logs
  const filteredNavData = isAgent
    ? navData.navMain.filter(item => 
        item.url === '/conversations' || item.url === '/logs'
      )
    : navData.navMain;

  const navItems = filteredNavData.map(item => ({
    ...item,
    isActive: location.pathname.startsWith(item.url),
    className: 'font-bold',
  }));

  // MASTERS section - only visible to Super Admin and Org Admin
  const mastersSection = (isSuperAdmin || isOrgAdmin) ? {
    title: "MASTERS",
    items: [
      {
        title: "Users",
        url: "/users",
        icon: Users,
        isActive: location.pathname.startsWith('/users'),
        items: [
          {
            title: "All Users",
            url: "/users",
          },
          {
            title: "Create User",
            url: "/users/create",
          }
        ]
      },
      ...(isSuperAdmin ? [
        {
          title: "Organizations",
          url: "/organizations",
          icon: Building,
          isActive: location.pathname.startsWith('/organizations'),
        } as NavItem,
        {
          title: "Roles & Permissions",
          url: "/roles",
          icon: Shield,
          isActive: location.pathname.startsWith('/roles'),
        } as NavItem,
      ] : []),
    ]
  } : null;

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader className="p-4 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-green-500 rounded-lg flex items-center justify-center">
              <MessageSquare className="w-4 h-4 text-white" />
            </div>
            <img src="/logo.png" alt="Logo" className="object-contain h-4" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-900">Oliva CRM</h2>
            <p className="text-xs text-gray-500">WhatsApp Business</p>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <NavMain 
          items={navItems} 
          sections={mastersSection ? [mastersSection] : undefined}
        />
      </SidebarContent>
      <SidebarFooter>
        {userData && <NavUser user={userData} />}
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
