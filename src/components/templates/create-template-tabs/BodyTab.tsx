import React, { useState, useEffect } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface BodyTabProps {
  bodyData: {
    text?: string;
    example?: {
      body_text?: string[][];
    };
  };
  updateBodyData: (path: string, value: any) => void;
}

export function BodyTab({ bodyData, updateBodyData }: BodyTabProps) {
  const [extractedVars, setExtractedVars] = useState<string[]>([]);

  const extractVariables = (text: string) => {
    const regex = /\{\{(\d+)\}\}/g;
    const matches = new Set<string>();
    let match;
    while ((match = regex.exec(text)) !== null) {
      matches.add(match[1]);
    }
    return Array.from(matches).sort((a, b) => parseInt(a) - parseInt(b));
  };

  useEffect(() => {
    const vars = extractVariables(bodyData.text || "");
    setExtractedVars(vars);

    if (vars.length > 0 && !bodyData.example?.body_text) {
      // Initialize with one row of example values
      updateBodyData("example.body_text", [new Array(vars.length).fill("")]);
    }
  }, [bodyData.text]);

  const handleExampleChange = (index: number, value: string) => {
    const currentExamples = bodyData.example?.body_text?.[0] || [];
    const updatedExamples = [...currentExamples];
    updatedExamples[index] = value;
    updateBodyData("example.body_text", [updatedExamples]); // Wrap in array to keep 2D
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Body (Required)</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Textarea
          value={bodyData.text || ""}
          onChange={e => updateBodyData("text", e.target.value)}
          placeholder="Hi {{1}}, your order {{2}} has been shipped and will arrive by {{3}}."
          className="min-h-[100px]"
        />
        <div className="flex justify-between items-center">
          <p className="text-sm text-muted-foreground">Use variables like {`{{1}}, {{2}}`}, etc.</p>
          <p className="text-sm text-muted-foreground">
            {(bodyData.text || "").length}/1024
          </p>
        </div>

        {extractedVars.length > 0 && (
          <div className="space-y-4 pt-4 border-t">
            <h4 className="font-medium">Example Values</h4>
            {extractedVars.map((varNum, index) => (
              <div key={varNum} className="space-y-2">
                <Label htmlFor={`var-${varNum}`}>Variable {`{{${varNum}}}`}</Label>
                <Input
                  id={`var-${varNum}`}
                  value={bodyData.example?.body_text?.[0]?.[index] || ""}
                  onChange={e => handleExampleChange(index, e.target.value)}
                  placeholder={`Example for {{${varNum}}}`}
                />
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
