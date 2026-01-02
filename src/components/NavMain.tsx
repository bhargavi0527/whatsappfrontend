import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { LucideIcon, ChevronDown } from 'lucide-react';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface NavItem {
  title: string;
  url: string;
  icon: LucideIcon;
  isActive?: boolean;
  badge?: number;
  items?: {
    title: string;
    url: string;
  }[];
}

interface NavSection {
  title: string;
  items: NavItem[];
}

interface NavMainProps {
  items: NavItem[];
  sections?: NavSection[];
}

export function NavMain({ items, sections }: NavMainProps) {
  const [openSections, setOpenSections] = useState<Set<string>>(new Set(['MASTERS']));

  const toggleSection = (sectionTitle: string) => {
    setOpenSections(prev => {
      const newSet = new Set(prev);
      if (newSet.has(sectionTitle)) {
        newSet.delete(sectionTitle);
      } else {
        newSet.add(sectionTitle);
      }
      return newSet;
    });
  };

  return (
    <div className="px-2 py-2 space-y-4">
      {/* Regular navigation items */}
      {items.map((item) => (
        <Collapsible key={item.title} defaultOpen={item.items && item.items.some(subItem => window.location.pathname.startsWith(subItem.url))}>
          <CollapsibleTrigger asChild>
            <Link
              to={item.url}
              className={cn(
                "flex items-center justify-between p-2 rounded-lg hover:bg-gray-100 transition-colors",
                item.isActive ? 'bg-blue-500 text-white' : 'text-gray-700'
              )}
            >
              <div className="flex items-center gap-3">
                {React.createElement(item.icon, { className: "w-5 h-5" })}
                <span className="font-medium">{item.title}</span>
              </div>
              {item.badge && (
                <Badge variant="secondary" className="bg-green-100 text-green-800">
                  {item.badge}
                </Badge>
              )}
            </Link>
          </CollapsibleTrigger>
          {item.items && (
            <CollapsibleContent>
              <div className="ml-9 mt-1 space-y-1">
                {item.items.map((subItem) => (
                  <Link
                    key={subItem.title}
                    to={subItem.url}
                    className="block px-2 py-1 text-sm text-gray-600 hover:text-gray-900 rounded-md hover:bg-gray-50"
                  >
                    {subItem.title}
                  </Link>
                ))}
              </div>
            </CollapsibleContent>
          )}
        </Collapsible>
      ))}

      {/* Sectioned navigation (like MASTERS) */}
      {sections && sections.map((section) => {
        const isOpen = openSections.has(section.title);
        const hasActiveItem = section.items.some(item => 
          item.isActive || (item.items && item.items.some(subItem => window.location.pathname.startsWith(subItem.url)))
        );

        return (
          <div key={section.title} className="space-y-1">
            <Collapsible open={isOpen} onOpenChange={() => toggleSection(section.title)}>
              <CollapsibleTrigger className="w-full flex items-center justify-between px-2 py-2 rounded-lg hover:bg-blue-50 bg-blue-50/50 transition-colors">
                <span className="font-bold text-sm text-blue-700 uppercase tracking-wide">
                  {section.title}
                </span>
                <ChevronDown 
                  className={cn(
                    "w-4 h-4 text-blue-700 transition-transform",
                    isOpen && "transform rotate-180"
                  )} 
                />
              </CollapsibleTrigger>
              <CollapsibleContent>
                <div className="mt-1 space-y-1">
                  {section.items.map((item) => (
                    <Link
                      key={item.title}
                      to={item.url}
                      className={cn(
                        "flex items-center gap-3 p-2 rounded-lg transition-colors",
                        item.isActive 
                          ? 'bg-blue-500 text-white shadow-sm' 
                          : 'text-gray-700 hover:bg-gray-100'
                      )}
                    >
                      {React.createElement(item.icon, { className: "w-5 h-5" })}
                      <span className="font-medium">{item.title}</span>
                      {item.badge && (
                        <Badge variant="secondary" className="ml-auto bg-green-100 text-green-800">
                          {item.badge}
                        </Badge>
                      )}
                    </Link>
                  ))}
                </div>
              </CollapsibleContent>
            </Collapsible>
          </div>
        );
      })}
    </div>
  );
} 