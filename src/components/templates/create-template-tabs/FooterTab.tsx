
import React from "react";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface FooterTabProps {
  footerData: {
    text?: string;
  };
  updateFooterData: (path: string, value: any) => void;
}

export function FooterTab({ footerData, updateFooterData }: FooterTabProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Footer (Optional)</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Input
          value={footerData.text || ""}
          onChange={e => updateFooterData("text", e.target.value)}
          placeholder="Thank you for shopping with us!"
        />
        <div className="flex justify-between items-center">
          <p className="text-sm text-muted-foreground">No variables allowed</p>
          <p className="text-sm text-muted-foreground">
            {(footerData.text || "").length}/60
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
