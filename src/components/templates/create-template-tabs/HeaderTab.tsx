import React, { useState, useEffect } from "react";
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
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import axios from "axios";
import { api } from "@/lib/api";

// Assuming these types are available in a shared file
type HeaderType = "NONE" | "TEXT" | "IMAGE" | "VIDEO" | "DOCUMENT";

interface HeaderTabProps {
  headerData: {
    format?: HeaderType;
    text?: string;
    example?: {
      header_text?: string[];
      preview_media_url?: string;
    };
  };
  updateHeaderData: (path: string, value: any) => void;
}

export function HeaderTab({ headerData, updateHeaderData }: HeaderTabProps) {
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
    if (headerData.format === "TEXT") {
      const vars = extractVariables(headerData.text || "");
      setExtractedVars(vars);
      if (vars.length > 0 && !headerData.example?.header_text) {
        updateHeaderData("example.header_text", new Array(vars.length).fill(""));
      }
    } else {
      setExtractedVars([]);
    }
    if (!["IMAGE", "VIDEO", "DOCUMENT"].includes(headerData.format || "")) {
      updateHeaderData("example.preview_media_url", undefined);
    }
  }, [headerData.text, headerData.format]);

  const handleExampleChange = (index: number, value: string) => {
    const newExamples = [...(headerData.example?.header_text || [])];
    newExamples[index] = value;
    updateHeaderData("example.header_text", newExamples);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Header (Optional)</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Select 
          value={headerData.format} 
          onValueChange={v => updateHeaderData("format", v as HeaderType)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select header type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="NONE">None</SelectItem>
            <SelectItem value="TEXT">Text</SelectItem>
            <SelectItem value="IMAGE">Image</SelectItem>
            <SelectItem value="VIDEO">Video</SelectItem>
            <SelectItem value="DOCUMENT">Document</SelectItem>
          </SelectContent>
        </Select>

        {headerData.format === "TEXT" && (
            <div className="space-y-2">
              <Label>Header Text</Label>
              <Input
                  value={headerData.text || ""}
                  onChange={e => updateHeaderData("text", e.target.value)}
                  placeholder="Hi {{1}}, your order {{2}} is ready"
              />
              <p className="text-sm text-muted-foreground">
                Use variables like {"{{1}}, {{2}}"} — example inputs will appear below.
              </p>

              {extractedVars.length > 0 && (
                  <div className="space-y-4 pt-4 border-t">
                    <h4 className="font-medium">Header Example Values</h4>
                    {extractedVars.map((varNum) => {
                      const index = parseInt(varNum) - 1;
                      const currentValue = headerData.example?.header_text?.[index] || "";
                      return (
                          <div key={varNum} className="space-y-2">
                            <Label htmlFor={`header-var-${varNum}`}>Value for </Label>
                            <Input
                                id={`header-var-${varNum}`}
                                value={currentValue}
                                onChange={(e) => {
                                  const newExamples = [...(headerData.example?.header_text || [])];
                                  newExamples[index] = e.target.value;
                                  updateHeaderData("example.header_text", newExamples);
                                }}
                                placeholder={`Example for {{${varNum}}}`}
                            />
                          </div>
                      );
                    })}
                  </div>
              )}
            </div>
        )}



        {["IMAGE", "VIDEO", "DOCUMENT"].includes(headerData.format || "") && (
  <div className="space-y-2">
    {/* Image Preview - show from URL in header_text or preview_media_url */}
    {headerData.format === "IMAGE" && (
      (() => {
        const mediaValue = headerData.example?.header_text?.[0] || "";
        const previewUrl = headerData.example?.preview_media_url;
        const isUrl = mediaValue.startsWith("http://") || mediaValue.startsWith("https://");
        const isResumableHandle = mediaValue.startsWith("4:") && mediaValue.length > 50;
        const displayUrl = previewUrl || (isUrl ? mediaValue : null);

        if (displayUrl) {
          return (
            <div className="mb-4">
              <Label className="mb-2 block">Current Image</Label>
              <img
                src={displayUrl}
                alt="Header preview"
                className="max-w-full h-auto max-h-48 rounded-lg border object-contain bg-gray-50"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
              {isUrl && !previewUrl && (
                <p className="text-sm text-amber-600 mt-2">
                  This is the original template's image. You must upload a new image for this copy.
                </p>
              )}
            </div>
          );
        }
        return null;
      })()
    )}

    <Label>Media ID</Label>
    <Input
        value={headerData.example?.header_text?.[0] || ""}
        onChange={e => updateHeaderData("example.header_text", [e.target.value])}
        placeholder="Enter media ID or upload a file below"
        disabled={true}
    />


    <Label className="pt-2">Upload File</Label>
    <Input
      type="file"
      accept={
        headerData.format === "IMAGE"
          ? "image/*"
          : headerData.format === "VIDEO"
          ? "video/*"
          : "application/pdf,application/msword"
      }
      onChange={async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const formData = new FormData();
        formData.append("file", file);

        try {
          const reader = new FileReader();
          reader.onload = () => {
            updateHeaderData("example.preview_media_url", reader.result);
          };
          reader.readAsDataURL(file);

          // Use the template-specific upload endpoint that uses Facebook's Resumable Upload API
          // This returns a valid media handle for template creation
          const res = await api.post("/templates/upload-header-image", formData, {
            headers: { "Content-Type": "multipart/form-data" },
          });
          const mediaId = res.data.media_id || res.data.id || res.data?.data?.id;
          if (mediaId) {
            // Store into header_text so the disabled Media ID field displays it
            updateHeaderData("example.header_text", [mediaId]);
          }
          else {
            alert("Upload succeeded but media ID was not returned.");
          }
        } catch (err: any) {
          console.error(err);
          const errorMsg = err?.response?.data?.detail || err?.message || "Media upload failed.";
          alert(errorMsg);
        }
      }}
    />
    <p className="text-sm text-muted-foreground">
      After upload, the Media ID will be auto-filled above. Create the template immediately - media handles expire quickly.
    </p>
  </div>
)}
        {headerData.format && headerData.format !== "NONE" && (
            <div className="pt-4 mt-4 border-t">
              <h4 className="font-medium mb-2">Header JSON Preview</h4>
                <pre className="bg-muted p-4 rounded text-sm overflow-auto whitespace-pre-wrap">
        {JSON.stringify(
            {
              type: "HEADER",
              format: headerData.format,
              ...(headerData.format === "TEXT"
                  ? {
                    text: headerData.text || "",
                    example: {
                      header_text: headerData.example?.header_text || [],
                    },
                  }
                  : ["IMAGE", "VIDEO", "DOCUMENT"].includes(headerData.format)
                      ? {
                        example: {
                          // header_handle must be plain strings, not objects
                          header_handle: headerData.example?.header_text || [],
                        },
                      }
                      : {}),
            },
            null,
            2
        )}
      </pre>
            </div>
        )}

      </CardContent>

    </Card>
  );
}