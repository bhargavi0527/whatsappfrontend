import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Builds the campaign content payload dynamically based on type and fields.
 * @param type The content type (text, image, document, template)
 * @param fields The fields relevant to the type
 */
export function buildCampaignContentPayload(type: string, fields: any, templates?: any[], isEditMode?: boolean, initialContent?: any) {
  switch (type) {
    case 'text':
      return {
        type: 'text',
        content: { body: fields.body },
      };
    case 'image':
      return {
        type: 'image',
        content: { id: fields.imageFileId, caption: fields.imageCaption },
      };
    case 'document':
      return {
        type: 'document',
        content: { id: fields.documentFileId, caption: fields.documentCaption, filename: fields.filename },
      };
    case 'template': {
      let templateVars = fields.templateVars || {};
      if (templates && fields.selectedTemplateName) {
        const template = templates.find((t: any) => t.template_name === fields.selectedTemplateName);
        if (template) {
          if (isEditMode && initialContent?.type === 'template' && initialContent.content?.template_name === fields.selectedTemplateName) {
            templateVars = initialContent.content.template_vars || {};
          } else {
            const vars: Record<string, string> = {};
            Object.keys(template.template_vars).forEach(key => {
              vars[key] = template.template_vars[key] || '';
            });
            templateVars = vars;
          }
        }
      }
      return {
        type: 'template',
        content: {
          template_name: fields.selectedTemplateName,
          template_vars: templateVars,
        },
      };
    }
    default:
      return { type };
  }
}
