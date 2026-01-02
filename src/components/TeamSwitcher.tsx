import React from 'react';
import { LucideIcon } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Team {
  name: string;
  logo: LucideIcon;
  plan: string;
}

interface TeamSwitcherProps {
  teams: Team[];
}

export function TeamSwitcher({ teams }: TeamSwitcherProps) {
  return (
    <div className="flex items-center p-4">
      <Select defaultValue={teams[0].name}>
        <SelectTrigger className="w-full">
          <SelectValue>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
                {React.createElement(teams[0].logo, { className: "w-5 h-5 text-white" })}
              </div>
              <div className="flex flex-col">
                <span className="font-medium">{teams[0].name}</span>
                <span className="text-xs text-gray-500">{teams[0].plan}</span>
              </div>
            </div>
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {teams.map((team) => (
            <SelectItem key={team.name} value={team.name}>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
                  {React.createElement(team.logo, { className: "w-5 h-5 text-white" })}
                </div>
                <div className="flex flex-col">
                  <span className="font-medium">{team.name}</span>
                  <span className="text-xs text-gray-500">{team.plan}</span>
                </div>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
} 