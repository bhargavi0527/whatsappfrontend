
import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/lib/api";

import { GeneralTab } from "./create-template-tabs/GeneralTab";
import { HeaderTab } from "./create-template-tabs/HeaderTab";
import { BodyTab } from "./create-template-tabs/BodyTab";
import { FooterTab } from "./create-template-tabs/FooterTab";
import { ButtonsTab } from "./create-template-tabs/ButtonsTab";
import { PreviewTab } from "./create-template-tabs/PreviewTab";
import { AppLayout } from "../Layout/AppLayout";
import { TemplateButton } from "./templateButtonTypes";

// Assuming these types are defined in a shared file
type TemplateCategory = "UTILITY" | "MARKETING" | "AUTHENTICATION";
type HeaderType = "NONE" | "TEXT" | "IMAGE" | "VIDEO" | "DOCUMENT";

interface TemplateComponent {
  type: "HEADER" | "BODY" | "FOOTER" | "BUTTONS";
  format?: HeaderType;
  text?: string;
  buttons?: TemplateButton[];
  example?: {
    header_text?: string[];
    body_text?: string[][];
    preview_media_url?: string;
  };
}

interface TemplateData {
  name: string;
  language: string;
  category: TemplateCategory;
  components: TemplateComponent[];
}

interface MetaTemplate {
  name: string;
  language: string;
  category: string;
  status?: string;
  components?: any[];
}

interface CreateTemplateFormProps {
  onFinished: () => void;
  initialTemplate?: MetaTemplate;
}

// Helper function to convert Meta template to form data
function convertMetaTemplateToFormData(template: MetaTemplate): TemplateData {
  const defaultComponents: TemplateComponent[] = [
    { type: "HEADER", format: "NONE", example: { header_text: [""] } },
    { type: "BODY", text: "", example: { body_text: [] } },
    { type: "FOOTER", text: "" },
    { type: "BUTTONS", buttons: [] },
  ];

  if (!template.components || template.components.length === 0) {
    return {
      name: template.name + "_copy",
      language: template.language || "en_US",
      category: (template.category || "UTILITY") as TemplateCategory,
      components: defaultComponents,
    };
  }

  const formComponents: TemplateComponent[] = [];

  // Find and convert each component
  const headerComp = template.components.find((c: any) => c.type === "HEADER");
  const bodyComp = template.components.find((c: any) => c.type === "BODY");
  const footerComp = template.components.find((c: any) => c.type === "FOOTER");
  const buttonsComp = template.components.find((c: any) => c.type === "BUTTONS");

  // Header
  formComponents.push({
    type: "HEADER",
    format: (headerComp?.format || "NONE") as HeaderType,
    text: headerComp?.text || "",
    example: {
      header_text: headerComp?.example?.header_text || headerComp?.example?.header_handle || [""],
    },
  });

  // Body
  formComponents.push({
    type: "BODY",
    text: bodyComp?.text || "",
    example: {
      body_text: bodyComp?.example?.body_text || [],
    },
  });

  // Footer
  formComponents.push({
    type: "FOOTER",
    text: footerComp?.text || "",
  });

  // Buttons - convert from Meta format to form format
  const formButtons: TemplateButton[] = (buttonsComp?.buttons || []).map((btn: any) => {
    const base: TemplateButton = {
      kind: "QUICK_REPLY",
      text: btn.text || "",
    };

    switch (btn.type) {
      case "PHONE_NUMBER":
        base.kind = "CALL_PHONE";
        base.phoneNumber = btn.phone_number || "";
        break;
      case "URL":
        base.kind = "VISIT_WEBSITE";
        base.url = btn.url || "";
        base.urlType = btn.url_type || "STATIC";
        base.urlExample = btn.example?.[0] || "";
        break;
      case "QUICK_REPLY":
        base.kind = "QUICK_REPLY";
        break;
      case "COPY_CODE":
        base.kind = "COPY_CODE";
        base.couponCode = btn.example?.[0] || "";
        break;
      case "FLOW":
        base.kind = "FLOW";
        base.flowId = btn.flow_id || "";
        base.flowCta = btn.flow_cta || "";
        base.flowAction = btn.flow_action || "NAVIGATE";
        break;
    }

    return base;
  });

  formComponents.push({
    type: "BUTTONS",
    buttons: formButtons,
  });

  return {
    name: template.name + "_copy",  // Append _copy since we can't edit existing templates
    language: template.language || "en_US",
    category: (template.category || "UTILITY") as TemplateCategory,
    components: formComponents,
  };
}

export function CreateTemplateForm({ onFinished, initialTemplate }: CreateTemplateFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const getInitialData = (): TemplateData => {
    if (initialTemplate) {
      return convertMetaTemplateToFormData(initialTemplate);
    }
    return {
      name: "",
      language: "en_US",
      category: "UTILITY",
      components: [
        { type: "HEADER", format: "NONE", example: { header_text: [""] } },
        { type: "BODY", text: "", example: { body_text: [] } },
        { type: "FOOTER", text: "" },
        { type: "BUTTONS", buttons: [] },
      ],
    };
  };

  const [templateData, setTemplateData] = useState<TemplateData>(getInitialData);

  const updateTemplateData = (path: string, value: any) => {
    setTemplateData(prev => {
        const newData = { ...prev };
        const keys = path.split(".");
        let current: any = newData;
        for (let i = 0; i < keys.length - 1; i++) {
            const key = keys[i];
            const nextKey = keys[i+1];
            if (key === 'components' && nextKey.match(/^\d+$/)) {
                current = current[key][parseInt(nextKey)];
                i++;
            } else {
                current = current[key];
            }
        }
        current[keys[keys.length - 1]] = value;
        return newData;
    });
  };

  const validateTemplateName = (name: string) => {
    return /^[a-z0-9_]+$/.test(name);
  };

  const handleSubmit = async () => {
    if (!validateTemplateName(templateData.name)) {
      toast({ title: "Validation Error", description: "Template name must be in snake_case format", variant: "destructive" });
      return;
    }
    const body = templateData.components.find(c => c.type === "BODY")?.text;
    if (!body || body.length > 1024) {
      toast({ title: "Validation Error", description: "Body text is required and must not exceed 1024 characters", variant: "destructive" });
      return;
    }
    const footer = templateData.components.find(c => c.type === "FOOTER")?.text;
    if (footer && footer.length > 60) {
      toast({ title: "Validation Error", description: "Footer must not exceed 60 characters", variant: "destructive" });
      return;
    }

    // Build API payload to match backend schema exactly
    const buildPayload = () => {
      const payload: any = {
        name: templateData.name,
        language: templateData.language,
        category: templateData.category,
        components: [] as any[],
      };

      const header = templateData.components.find(c => c.type === "HEADER");
      const body = templateData.components.find(c => c.type === "BODY");
      const footer = templateData.components.find(c => c.type === "FOOTER");
      const buttons = templateData.components.find(c => c.type === "BUTTONS");

      const hasVariables = (text?: string) => /\{\{\d+\}\}/.test(text || "");

      // HEADER
      if (header && header.format && header.format !== "NONE") {
        const headerComponent: any = { type: "HEADER", format: header.format };
        if (header.format === "TEXT") {
          if (header.text) headerComponent.text = header.text;
          if (hasVariables(header.text)) {
            const headerTextExamples = header.example?.header_text || [];
            if (headerTextExamples.length > 0) {
              headerComponent.example = { header_text: headerTextExamples };
            }
          }
        } else {
          // Media headers must use header_handle for examples.
          // Facebook requires header_handle to be an array of PLAIN STRINGS, not objects
          if (header.example?.header_text && header.example.header_text.length > 0) {
            const headerHandlesRaw: any[] = header.example.header_text as any[];
            const headerHandles = headerHandlesRaw.map((item: any) => {
              // Extract string from object if it was stored as {id: "..."}
              if (item && typeof item === 'object' && 'id' in item) return String(item.id);
              if (typeof item === 'string') return item;
              return String(item ?? '');
            }).filter((h: string) => h.length > 0);
            if (headerHandles.length > 0) {
              headerComponent.example = { header_handle: headerHandles };
            }
          }
        }
        payload.components.push(headerComponent);
      }

      // BODY (always include)
      if (body) {
        const bodyComponent: any = { type: "BODY" };
        if (body.text) bodyComponent.text = body.text;
        if (hasVariables(body.text)) {
          const bodyExamples = body.example?.body_text || [];
          if (bodyExamples.length > 0) {
            bodyComponent.example = { body_text: bodyExamples };
          }
        }
        payload.components.push(bodyComponent);
      }

      // FOOTER (optional)
      if (footer && footer.text && footer.text.trim().length > 0) {
        payload.components.push({ type: "FOOTER", text: footer.text });
      }

      // BUTTONS (optional)
      if (buttons && buttons.buttons && buttons.buttons.length > 0) {
        const buildButtonPayload = (button: TemplateButton, index: number) => {
          const label = button.text?.trim();
          if (!label) {
            throw new Error(`Button ${index + 1} is missing display text`);
          }

          switch (button.kind) {
            case "QUICK_REPLY":
              return {
                type: "QUICK_REPLY",
                text: label,
              };
            case "VISIT_WEBSITE": {
              if (!button.url?.trim()) {
                throw new Error(`Button ${index + 1}: URL is required`);
              }
              const explicitType = button.urlType;
              const detectedDynamic = /\{\{\d+\}\}/.test(button.url);
              const urlType =
                explicitType ||
                (detectedDynamic ? "DYNAMIC" : ("STATIC" as "STATIC" | "DYNAMIC"));

              if (urlType === "DYNAMIC" && !detectedDynamic) {
                throw new Error(
                  `Button ${index + 1}: Dynamic URLs must include at least one {{variable}}`
                );
              }

              if (urlType === "DYNAMIC" && !button.urlExample?.trim()) {
                throw new Error(
                  `Button ${index + 1}: Provide a sample URL for Meta review`
                );
              }

              return {
                type: "URL",
                text: label,
                url: button.url.trim(),
                url_type: urlType,
                ...(button.urlExample?.trim()
                  ? { example: [button.urlExample.trim()] }
                  : {}),
              };
            }
            case "CALL_PHONE": {
              if (!button.phoneNumber?.trim()) {
                throw new Error(`Button ${index + 1}: phone number is required`);
              }
              return {
                type: "PHONE_NUMBER",
                text: label,
                phone_number: button.phoneNumber.trim(),
              };
            }
            case "CALL_WHATSAPP": {
              if (!button.phoneNumber?.trim()) {
                throw new Error(
                  `Button ${index + 1}: WhatsApp number is required`
                );
              }
              return {
                type: "PHONE_NUMBER",
                text: label,
                phone_number: button.phoneNumber.trim(),
              };
            }
            case "COPY_CODE": {
              if (!button.couponCode?.trim()) {
                throw new Error(`Button ${index + 1}: offer code is required`);
              }
              return {
                type: "COPY_CODE",
                text: label,
                example: [button.couponCode.trim()],
              };
            }
            case "FLOW": {
              if (!button.flowId?.trim()) {
                throw new Error(`Button ${index + 1}: flow ID is required`);
              }
              const flowPayload: any = {
                type: "FLOW",
                text: label,
                flow_id: button.flowId.trim(),
                flow_cta: button.flowCta?.trim() || label,
                flow_action: button.flowAction || "NAVIGATE",
              };

              if (button.flowAction === "DATA_EXCHANGE") {
                if (!button.flowToken?.trim()) {
                  throw new Error(
                    `Button ${index + 1}: flow token is required for data exchange`
                  );
                }
                flowPayload.flow_token = button.flowToken.trim();
              }

              if (button.flowWelcomeBody?.trim()) {
                flowPayload.flow_welcome_screen = {
                  body: button.flowWelcomeBody.trim(),
                  button:
                    button.flowWelcomeButton?.trim() ||
                    button.flowCta?.trim() ||
                    label,
                };
              }

              return flowPayload;
            }
            default:
              throw new Error(`Unsupported button type on row ${index + 1}`);
          }
        };

        const normalizedButtons = buttons.buttons.map(buildButtonPayload);
        payload.components.push({ type: "BUTTONS", buttons: normalizedButtons });
      }

      return payload;
    };

    let payload;
    try {
      payload = buildPayload();
    } catch (error: any) {
      toast({
        title: "Validation Error",
        description: error?.message || "Unable to build template payload",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await api.post("/templates/", payload);
      toast({ title: "Success", description: "Template submitted for approval" });
      onFinished();
    } catch (err: any) {
      const message = err?.response?.data?.detail || err?.message || "Failed to submit template";
      toast({ title: "Error", description: message, variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6 p-6">
        <div className="flex items-center justify-between pb-2 border-b mb-4">
          <div>
            <h1 className="text-3xl font-bold text-[#00b2b8]">Create Template</h1>
            <p className="text-gray-500">
              Configure your WhatsApp template on the left and see a live phone preview on the right.
            </p>
          </div>
        </div>

        {/* Main layout: left form, right live phone preview */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)] gap-6 items-start">
          {/* Left: Single-page form – all sections stacked */}
          <div className="space-y-4">
            <GeneralTab
              templateData={templateData}
              updateTemplateData={updateTemplateData}
              validateTemplateName={validateTemplateName}
            />

            <HeaderTab
              headerData={templateData.components.find(c => c.type === "HEADER")!}
              updateHeaderData={(field, value) => updateTemplateData(`components.0.${field}`, value)}
            />

            <BodyTab
              bodyData={{
                text: templateData.components.find(c => c.type === "BODY")?.text,
                example: {
                  body_text: [
                    (templateData.components.find(c => c.type === "BODY")?.example?.body_text || []).flat(),
                  ],
                },
              }}
              updateBodyData={(field, value) => updateTemplateData(`components.1.${field}`, value)}
            />

            <FooterTab
              footerData={templateData.components.find(c => c.type === "FOOTER")!}
              updateFooterData={(field, value) => updateTemplateData(`components.2.${field}`, value)}
            />

            <ButtonsTab
              buttonsData={templateData.components.find(c => c.type === "BUTTONS")!}
              updateButtonsData={(field, value) => updateTemplateData(`components.3.${field}`, value)}
            />

            <div className="flex justify-end gap-4 pt-2">
              <Button variant="outline" onClick={() => onFinished()}>
                Cancel
              </Button>
              <Button onClick={handleSubmit} disabled={isSubmitting}>
                {isSubmitting ? "Submitting..." : "Submit Template"}
              </Button>
            </div>
          </div>

          {/* Right: Phone-style live preview */}
          <div className="lg:sticky lg:top-20">
            <div className="mx-auto max-w-xs sm:max-w-sm">
              <div className="relative rounded-[36px] bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-3 shadow-2xl">
                {/* Notch / top bar */}
                <div className="mx-auto mb-3 h-6 w-24 rounded-full bg-black/40" />
                {/* Phone body */}
                <div className="rounded-[28px] bg-[#ECE5DD] p-3 min-h-[320px]">
                  <div className="mb-2 flex items-center gap-2 text-xs text-white bg-[#075E54] rounded-2xl px-3 py-2 shadow">
                    <div className="h-6 w-6 rounded-full bg-white/10 border border-white/30 flex items-center justify-center text-[10px]">
                      O
                    </div>
                    <div className="flex-1">
                      <div className="font-semibold truncate">
                        {templateData.name || "Template preview"}
                      </div>
                      <div className="text-[10px] text-white/80">
                        {templateData.language || "en_US"} · {templateData.category || "UTILITY"}
                      </div>
                    </div>
                  </div>

                  <div className="mt-2 bg-white/90 rounded-2xl p-2 shadow-inner overflow-hidden max-h-[460px]">
                    <PreviewTab templateData={templateData} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
