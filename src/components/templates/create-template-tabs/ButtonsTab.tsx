
import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { TemplateButton, ButtonKind } from "../templateButtonTypes";

interface ButtonsTabProps {
  buttonsData: {
    buttons?: TemplateButton[];
  };
  updateButtonsData: (path: string, value: any) => void;
}

const QUICK_REPLY_LIMIT = 3;
const CTA_LIMIT = 2;
const CTA_KINDS: ButtonKind[] = [
  "VISIT_WEBSITE",
  "CALL_PHONE",
  "CALL_WHATSAPP",
  "COPY_CODE",
  "FLOW",
];

const BUTTON_LABELS: Record<ButtonKind, string> = {
  QUICK_REPLY: "Custom (Quick reply)",
  VISIT_WEBSITE: "Visit website",
  CALL_PHONE: "Call phone number",
  CALL_WHATSAPP: "Call on WhatsApp",
  COPY_CODE: "Copy offer code",
  FLOW: "Complete flow",
};

const BUTTON_DESCRIPTIONS: Record<ButtonKind, string> = {
  QUICK_REPLY: "Reusable replies customers can tap to respond instantly.",
  VISIT_WEBSITE: "Opens a URL (static or dynamic with template variables).",
  CALL_PHONE: "Launches the device phone dialer with your number.",
  CALL_WHATSAPP: "Opens a WhatsApp voice/video call for the provided number.",
  COPY_CODE: "Displays and copies a coupon/offer code.",
  FLOW: "Opens a WhatsApp Flow for advanced journeys.",
};

const defaultConfig: Record<ButtonKind, TemplateButton> = {
  QUICK_REPLY: { kind: "QUICK_REPLY", text: "" },
  VISIT_WEBSITE: {
    kind: "VISIT_WEBSITE",
    text: "",
    urlType: "STATIC",
    url: "",
  },
  CALL_PHONE: { kind: "CALL_PHONE", text: "", phoneNumber: "" },
  CALL_WHATSAPP: { kind: "CALL_WHATSAPP", text: "", phoneNumber: "" },
  COPY_CODE: { kind: "COPY_CODE", text: "", couponCode: "" },
  FLOW: {
    kind: "FLOW",
    text: "",
    flowId: "",
    flowCta: "",
    flowAction: "NAVIGATE",
    flowWelcomeBody: "",
  },
};

export function ButtonsTab({ buttonsData, updateButtonsData }: ButtonsTabProps) {
  const { toast } = useToast();
  const buttons = buttonsData.buttons || [];

const quickReplyCount = buttons.filter(b => b.kind === "QUICK_REPLY").length;
const ctaCount = buttons.filter(b => CTA_KINDS.includes(b.kind)).length;

const canAddQuickReply = quickReplyCount < QUICK_REPLY_LIMIT;
const canAddCta = ctaCount < CTA_LIMIT;

  const addButton = (kind: ButtonKind) => {
    if (kind === "QUICK_REPLY" && !canAddQuickReply) {
      toast({
        title: "Limit reached",
        description: `You can add at most ${QUICK_REPLY_LIMIT} quick replies.`,
        variant: "destructive",
      });
      return;
    }
    if (kind !== "QUICK_REPLY" && !canAddCta) {
      toast({
        title: "Limit reached",
        description: `You can add at most ${CTA_LIMIT} CTA buttons.`,
        variant: "destructive",
      });
      return;
    }

    updateButtonsData("buttons", [
      ...buttons,
      { ...defaultConfig[kind] },
    ]);
  };

  const removeButton = (index: number) => {
    const newButtons = [...buttons];
    newButtons.splice(index, 1);
    updateButtonsData("buttons", newButtons);
  };

  const updateButton = (index: number, updatedButton: TemplateButton) => {
    const newButtons = [...buttons];
    newButtons[index] = updatedButton;
    updateButtonsData("buttons", newButtons);
  };

  const renderVisitWebsiteFields = (button: TemplateButton, index: number) => (
    <div className="space-y-3">
      <Label>Destination URL</Label>
      <Input
        value={button.url || ""}
        onChange={e =>
          updateButton(index, { ...button, url: e.target.value })
        }
        placeholder="https://example.com/{{1}}"
      />
      <Label>URL behavior</Label>
      <Select
        value={button.urlType || "STATIC"}
        onValueChange={val =>
          updateButton(index, { ...button, urlType: val as "STATIC" | "DYNAMIC" })
        }
      >
        <SelectTrigger>
          <SelectValue placeholder="Select behavior" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="STATIC">Static (same url for everyone)</SelectItem>
          <SelectItem value="DYNAMIC">
            Dynamic (requires template variable)
          </SelectItem>
        </SelectContent>
      </Select>
      {button.urlType === "DYNAMIC" && (
        <div className="space-y-1">
          <Label>Example value for {"{{1}}"}</Label>
          <Input
            value={button.urlExample || ""}
            onChange={e =>
              updateButton(index, { ...button, urlExample: e.target.value })
            }
            placeholder="https://example.com/user-123"
          />
          <p className="text-xs text-muted-foreground">
            Required by Meta when using placeholders inside URLs.
          </p>
        </div>
      )}
    </div>
  );

  const renderCallFields = (
    button: TemplateButton,
    index: number,
    label: string
  ) => (
    <div className="space-y-3">
      <Label>{label}</Label>
      <Input
        value={button.phoneNumber || ""}
        onChange={e =>
          updateButton(index, { ...button, phoneNumber: e.target.value })
        }
        placeholder="+91XXXXXXXXXX"
      />
      <p className="text-xs text-muted-foreground">
        Include country code. Number must be registered on WhatsApp for WA calls.
      </p>
    </div>
  );

  const renderCopyCodeFields = (button: TemplateButton, index: number) => (
    <div className="space-y-3">
      <Label>Offer code</Label>
      <Input
        value={button.couponCode || ""}
        onChange={e =>
          updateButton(index, { ...button, couponCode: e.target.value })
        }
        placeholder="OLIVA2025"
      />
      <p className="text-xs text-muted-foreground">
        Meta requires at least one example code so they can validate formatting.
      </p>
    </div>
  );

  const renderFlowFields = (button: TemplateButton, index: number) => (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-1">
          <Label>Flow ID</Label>
          <Input
            value={button.flowId || ""}
            onChange={e =>
              updateButton(index, { ...button, flowId: e.target.value })
            }
            placeholder="123456789012345"
          />
        </div>
        <div className="space-y-1">
          <Label>CTA label (optional)</Label>
          <Input
            value={button.flowCta || ""}
            onChange={e =>
              updateButton(index, { ...button, flowCta: e.target.value })
            }
            placeholder="Complete flow"
          />
        </div>
      </div>

      <div className="space-y-1">
        <Label>Flow action</Label>
        <Select
          value={button.flowAction || "NAVIGATE"}
          onValueChange={val =>
            updateButton(index, {
              ...button,
              flowAction: val as "NAVIGATE" | "DATA_EXCHANGE",
            })
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="Select flow action" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="NAVIGATE">Navigate (default)</SelectItem>
            <SelectItem value="DATA_EXCHANGE">Data exchange</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {button.flowAction === "DATA_EXCHANGE" && (
        <div className="space-y-1">
          <Label>Flow token</Label>
          <Input
            value={button.flowToken || ""}
            onChange={e =>
              updateButton(index, { ...button, flowToken: e.target.value })
            }
            placeholder="flow-token-from-meta"
          />
        </div>
      )}

      <div className="space-y-1">
        <Label>Welcome screen body (optional)</Label>
        <Textarea
          value={button.flowWelcomeBody || ""}
          onChange={e =>
            updateButton(index, { ...button, flowWelcomeBody: e.target.value })
          }
          placeholder="Explain what customers should do inside the flow..."
        />
      </div>
      <div className="space-y-1">
        <Label>Welcome screen button label</Label>
        <Input
          value={button.flowWelcomeButton || ""}
          onChange={e =>
            updateButton(index, {
              ...button,
              flowWelcomeButton: e.target.value,
            })
          }
          placeholder="Continue"
        />
      </div>
    </div>
  );

  const renderKindFields = (button: TemplateButton, index: number) => {
    switch (button.kind) {
      case "QUICK_REPLY":
        return (
          <p className="text-xs text-muted-foreground">
            Quick replies have a 25-character limit and cannot contain variables.
          </p>
        );
      case "VISIT_WEBSITE":
        return renderVisitWebsiteFields(button, index);
      case "CALL_PHONE":
        return renderCallFields(button, index, "Phone number");
      case "CALL_WHATSAPP":
        return renderCallFields(button, index, "WhatsApp number");
      case "COPY_CODE":
        return renderCopyCodeFields(button, index);
      case "FLOW":
        return renderFlowFields(button, index);
      default:
        return null;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Buttons (Optional)</CardTitle>
        <p className="text-sm text-muted-foreground">
          Match the Meta template builder: add up to 3 quick replies or 2 CTA buttons.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="outline">
                + Add button
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuLabel>Quick reply</DropdownMenuLabel>
              <DropdownMenuItem
                onClick={() => addButton("QUICK_REPLY")}
                disabled={!canAddQuickReply}
              >
                Custom
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Call-to-action</DropdownMenuLabel>
              {CTA_KINDS.map(kind => (
                <DropdownMenuItem
                  key={kind}
                  onClick={() => addButton(kind)}
                  disabled={!canAddCta}
                >
                  {BUTTON_LABELS[kind]}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="secondary">{quickReplyCount}/{QUICK_REPLY_LIMIT} Quick replies</Badge>
            <Badge variant="secondary">{ctaCount}/{CTA_LIMIT} CTA</Badge>
          </div>
        </div>

        <div className="space-y-4">
          {buttons.length === 0 && (
            <div className="rounded border border-dashed p-6 text-center text-sm text-muted-foreground">
              No buttons added yet. Use the menu above to match Meta's template options.
            </div>
          )}
          {buttons.map((button, index) => (
            <div key={`${button.kind}-${index}`} className="space-y-3 rounded border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <Label className="flex items-center gap-2 text-sm font-semibold">
                    {BUTTON_LABELS[button.kind]}
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {BUTTON_DESCRIPTIONS[button.kind]}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeButton(index)}
                >
                  Remove
                </Button>
              </div>

              <div className="space-y-1">
                <Label>Button text</Label>
                <Input
                  value={button.text}
                  onChange={e =>
                    updateButton(index, { ...button, text: e.target.value })
                  }
                  placeholder="Eg. Book now"
                />
              </div>

              {renderKindFields(button, index)}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
