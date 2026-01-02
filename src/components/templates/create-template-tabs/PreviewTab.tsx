
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TemplateButton } from "../templateButtonTypes";

interface PreviewTabProps {
  templateData: any; // Using any for simplicity, you can define a stricter type
}

const CTA_KINDS = new Set<TemplateButton["kind"]>([
  "VISIT_WEBSITE",
  "CALL_PHONE",
  "CALL_WHATSAPP",
  "COPY_CODE",
  "FLOW",
]);

export function PreviewTab({ templateData }: PreviewTabProps) {
  const components = templateData.components || [];
  const headerComponent = components.find((c: any) => c.type === "HEADER");
  const bodyComponent = components.find((c: any) => c.type === "BODY");
  const footerComponent = components.find((c: any) => c.type === "FOOTER");
  const buttonsComponent = components.find((c: any) => c.type === "BUTTONS");
  const rawButtons: TemplateButton[] =
    buttonsComponent?.buttons?.map((button: any) => ({
      ...button,
      kind: button.kind || button.type || "QUICK_REPLY",
    })) || [];

  const quickReplies = rawButtons.filter(b => b.kind === "QUICK_REPLY");
  const ctas = rawButtons.filter(b => CTA_KINDS.has(b.kind));

  const getExampleValue = (varNum: string, componentType: "header" | "body") => {
    const index = parseInt(varNum, 10) - 1;
    if (componentType === "header") {
      const examples: string[] | undefined = headerComponent?.example?.header_text;
      if (Array.isArray(examples) && examples[index] !== undefined) {
        return examples[index];
      }
      return `{{${varNum}}}`;
    }
    if (componentType === "body") {
      const examples: string[][] | undefined = bodyComponent?.example?.body_text;
      if (
        Array.isArray(examples) &&
        Array.isArray(examples[0]) &&
        examples[0][index] !== undefined
      ) {
        return examples[0][index];
      }
      return `{{${varNum}}}`;
    }
    return `{{${varNum}}}`;
  };

  const renderPreviewText = (text: string, componentType: "header" | "body") =>
    text.replace(/\{\{(\d+)\}\}/g, (_, num) => getExampleValue(num, componentType));

  const renderHeader = () => {
    if (!headerComponent || !headerComponent.format || headerComponent.format === "NONE") {
      return null;
    }

    if (headerComponent.format === "TEXT" && headerComponent.text) {
      return <div className="font-semibold">{renderPreviewText(headerComponent.text, "header")}</div>;
    }

    const mediaId =
      headerComponent.example?.header_text?.[0] ||
      headerComponent.example?.header_handle?.[0]?.id ||
      headerComponent.text;
    const previewUrl = headerComponent.example?.preview_media_url;

    let mediaLabel = "Media attachment";
    if (headerComponent.format === "IMAGE") mediaLabel = "Image";
    if (headerComponent.format === "VIDEO") mediaLabel = "Video";
    if (headerComponent.format === "DOCUMENT") mediaLabel = "Document";

    if (headerComponent.format === "IMAGE" && previewUrl) {
      return (
        <div className="rounded-md border bg-white p-2 text-center">
          <img
            src={previewUrl}
            alt="Header preview"
            className="mx-auto max-h-48 rounded object-contain"
          />
          <p className="mt-2 text-xs text-muted-foreground">media_id: {mediaId || "pending upload"}</p>
        </div>
      );
    }

    if (headerComponent.format === "VIDEO" && previewUrl) {
      return (
        <div className="rounded-md border bg-white p-2 text-center">
          <video
            src={previewUrl}
            controls
            className="mx-auto max-h-56 rounded"
          />
          <p className="mt-2 text-xs text-muted-foreground">media_id: {mediaId || "pending upload"}</p>
        </div>
      );
    }

    if (headerComponent.format === "DOCUMENT" && previewUrl) {
      return (
        <div className="rounded-md border bg-white p-4 text-center text-sm text-muted-foreground">
          <div className="font-medium text-gray-700">Document preview</div>
          <a
            href={previewUrl}
            target="_blank"
            rel="noreferrer"
            className="text-blue-600 underline"
          >
            Open uploaded file
          </a>
          <div className="mt-1 text-xs">media_id: {mediaId || "pending upload"}</div>
        </div>
      );
    }

    return (
      <div className="rounded-md border bg-white p-4 text-center text-sm text-muted-foreground">
        <div className="font-medium text-gray-700">{mediaLabel} header</div>
        <div className="mt-1 text-xs">media_id: {mediaId || "pending upload"}</div>
      </div>
    );
  };

  const renderCTADetails = (button: TemplateButton) => {
    switch (button.kind) {
      case "VISIT_WEBSITE":
        return (
          <p className="text-xs text-muted-foreground">
            Opens {button.urlType === "DYNAMIC" ? "dynamic" : "static"} URL:{" "}
            <span className="font-medium">{button.url || "https://example.com"}</span>
          </p>
        );
      case "CALL_PHONE":
        return (
          <p className="text-xs text-muted-foreground">
            Calls <span className="font-medium">{button.phoneNumber || "+91XXXXXXXXXX"}</span>
          </p>
        );
      case "CALL_WHATSAPP":
        return (
          <p className="text-xs text-muted-foreground">
            WhatsApp call to{" "}
            <span className="font-medium">{button.phoneNumber || "+91XXXXXXXXXX"}</span>
          </p>
        );
      case "COPY_CODE":
        return (
          <p className="text-xs text-muted-foreground">
            Copies offer code{" "}
            <span className="font-medium">{button.couponCode || "OLIVA2025"}</span>
          </p>
        );
      case "FLOW":
        return (
          <div className="text-xs text-muted-foreground space-y-1">
            <p>
              Launches flow <span className="font-medium">{button.flowId || "(flow id)"}</span>
            </p>
            {button.flowWelcomeBody && <p>{button.flowWelcomeBody}</p>}
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>WhatsApp Preview</CardTitle>
        <p className="text-sm text-muted-foreground">
          Live mock of what Meta shows while reviewing your template.
        </p>
      </CardHeader>
      <CardContent>
        <div className="space-y-4 rounded-lg border bg-gray-50 p-4">
          {renderHeader()}

          {bodyComponent?.text && (
            <div className="whitespace-pre-wrap text-sm leading-relaxed text-gray-900">
              {renderPreviewText(bodyComponent.text, "body")}
            </div>
          )}

          {footerComponent?.text && (
            <div className="text-xs uppercase tracking-wide text-gray-500">
              {footerComponent.text}
            </div>
          )}

          {quickReplies.length > 0 && (
            <div className="space-y-2 border-t pt-2">
              <p className="text-xs text-muted-foreground">Quick replies</p>
              <div className="flex flex-wrap gap-2">
                {quickReplies.map((button, idx) => (
                  <Button
                    key={`qr-${idx}`}
                    variant="outline"
                    className="rounded-full border-slate-300 bg-white px-4 py-1 text-xs"
                  >
                    {button.text || "Quick reply"}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {ctas.length > 0 && (
            <div className="space-y-3 border-t pt-3">
              <p className="text-xs text-muted-foreground">Call-to-action buttons</p>
              {ctas.map((button, idx) => (
                <div key={`cta-${idx}`} className="space-y-1">
                  <Button variant="secondary" className="w-full justify-center bg-white text-blue-600">
                    {button.text || "CTA button"}
                  </Button>
                  {renderCTADetails(button)}
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
