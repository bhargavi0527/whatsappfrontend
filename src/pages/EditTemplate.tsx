import React from "react";
import { AppLayout } from "@/components/Layout/AppLayout";
import { CreateTemplateForm } from "@/components/templates/CreateTemplateForm";
import { useNavigate, useLocation, useParams } from "react-router-dom";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Info } from "lucide-react";

export default function EditTemplate() {
  const navigate = useNavigate();
  const location = useLocation();
  const { templateName } = useParams();

  // Get template from navigation state
  const template = location.state?.template;

  if (!template) {
    return (
      <AppLayout>
        <div className="container mx-auto py-6 space-y-6">
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              Template data not found. Please go back to the templates list and try again.
            </AlertDescription>
          </Alert>
        </div>
      </AppLayout>
    );
  }

  // CreateTemplateForm already includes AppLayout, so just render it directly
  return (
    <CreateTemplateForm
      onFinished={() => {
        navigate("/templates");
      }}
      initialTemplate={template}
    />
  );
}
