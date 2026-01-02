import React from "react";
import { AppLayout } from "@/components/Layout/AppLayout";
import { CreateTemplateForm } from "@/components/templates/CreateTemplateForm";
import { useNavigate } from "react-router-dom";

export default function CreateTemplate() {
  const navigate = useNavigate();

  return (
    <AppLayout>
      <div className="container mx-auto py-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Create Template</h1>
            <p className="text-gray-500">Create a new WhatsApp message template</p>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow">
          <div className="p-6">
            <CreateTemplateForm
              onFinished={() => {
                navigate("/templates"); // Assuming you have a templates list page
              }}
            />
          </div>
        </div>
      </div>
    </AppLayout>
  );
} 