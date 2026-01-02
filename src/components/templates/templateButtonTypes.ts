export type ButtonKind =
  | "QUICK_REPLY"
  | "VISIT_WEBSITE"
  | "CALL_PHONE"
  | "CALL_WHATSAPP"
  | "COPY_CODE"
  | "FLOW";

export interface TemplateButton {
  /**
   * Builder-facing type (maps to Meta template button configuration on submit)
   */
  kind: ButtonKind;
  /**
   * Label users will see on WhatsApp
   */
  text: string;
  /**
   * Visit website specific fields
   */
  url?: string;
  urlType?: "STATIC" | "DYNAMIC";
  urlExample?: string;
  /**
   * Voice / WhatsApp call fields
   */
  phoneNumber?: string;
  /**
   * Copy offer code fields
   */
  couponCode?: string;
  /**
   * Flow CTA fields
   */
  flowId?: string;
  flowCta?: string;
  flowAction?: "NAVIGATE" | "DATA_EXCHANGE";
  flowToken?: string;
  flowWelcomeBody?: string;
  flowWelcomeButton?: string;
}

