import React from 'react';
import { Link } from 'react-router-dom';
import { LucideIcon } from 'lucide-react';
import { Separator } from "@/components/ui/separator";

interface Project {
  name: string;
  url: string;
  icon: LucideIcon;
}

interface NavProjectsProps {
  projects: Project[];
}

export function NavProjects({ projects }: NavProjectsProps) {
  return (
    <div className="px-2 py-2">
      <div className="px-2 mb-2">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
          Teams
        </h2>
      </div>
      <Separator className="my-2" />
      {projects.map((project) => (
        <Link
          key={project.name}
          to={project.url}
          className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-100"
        >
          {React.createElement(project.icon, { className: "w-5 h-5 text-gray-500" })}
          <span className="font-medium text-sm">{project.name}</span>
        </Link>
      ))}
    </div>
  );
} 