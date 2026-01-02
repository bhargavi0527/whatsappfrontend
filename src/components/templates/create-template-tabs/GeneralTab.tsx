
import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

// Assuming these types and constants are available in a shared file
type TemplateCategory = "UTILITY" | "MARKETING" | "AUTHENTICATION";
const LANGUAGES = [
  { code: "en_US", name: "English (US)" },
  { code: "es_MX", name: "Spanish (Mexico)" },
  { code: "hi_IN", name: "Hindi (India)" },
];

interface GeneralTabProps {
  templateData: {
    name: string;
    language: string;
    category: TemplateCategory;
  };
  updateTemplateData: (path: string, value: any) => void;
  validateTemplateName: (name: string) => boolean;
}

export function GeneralTab({ templateData, updateTemplateData, validateTemplateName }: GeneralTabProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Template Metadata</CardTitle>
        <CardDescription>Basic information about your template</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="template-name">Template Name</Label>
          <Input
            id="template-name"
            placeholder="order_update"
            value={templateData.name}
            onChange={e => updateTemplateData("name", e.target.value)}
            className={!validateTemplateName(templateData.name) ? "border-red-500" : ""}
          />
          <p className="text-sm text-muted-foreground">Use snake_case format (e.g., order_update)</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="language">Language</Label>
          <Select value={templateData.language} onValueChange={v => updateTemplateData("language", v)}>
            <SelectTrigger>
              <SelectValue placeholder="Select language" />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGES.map(lang => (
                <SelectItem key={lang.code} value={lang.code}>
                  {lang.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="category">Category</Label>
          <Select value={templateData.category} onValueChange={v => updateTemplateData("category", v as TemplateCategory)}>
            <SelectTrigger>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="UTILITY">Utility</SelectItem>
              <SelectItem value="MARKETING">Marketing</SelectItem>
              <SelectItem value="AUTHENTICATION">Authentication</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardContent>
    </Card>
  );
}
