import React, { useState } from "react";
import { AppLayout } from "@/components/Layout/AppLayout";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useToast } from "@/components/ui/use-toast";
import { Trash2, ChevronLeft, ChevronRight, Image, FileText, Video, Phone, ExternalLink, MessageSquare, Pencil } from "lucide-react";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogDescription,
} from "@/components/ui/alert-dialog";
import { templatesApi } from "@/lib/api";

// Helper to extract image URL from header component
const getHeaderImageUrl = (comp: any): string | null => {
  if (comp.type !== "HEADER" || comp.format !== "IMAGE") return null;

  // Try different possible locations for the image URL
  if (comp.example?.header_handle) {
    const handle = comp.example.header_handle;
    if (Array.isArray(handle) && handle.length > 0) {
      return typeof handle[0] === 'string' ? handle[0] : handle[0]?.id || null;
    }
  }
  return null;
};

// Component to render template component details
const TemplateComponentDisplay = ({ comp }: { comp: any }) => {
  const imageUrl = getHeaderImageUrl(comp);

  // Render HEADER with image
  if (comp.type === "HEADER") {
    return (
      <div className="border rounded-lg p-4 bg-white shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          {comp.format === "IMAGE" ? (
            <Image className="w-4 h-4 text-blue-500" />
          ) : comp.format === "VIDEO" ? (
            <Video className="w-4 h-4 text-purple-500" />
          ) : comp.format === "DOCUMENT" ? (
            <FileText className="w-4 h-4 text-orange-500" />
          ) : (
            <MessageSquare className="w-4 h-4 text-gray-500" />
          )}
          <span className="font-semibold text-sm text-gray-700">
            {comp.type} {comp.format && comp.format !== "NONE" ? `(${comp.format})` : ""}
          </span>
        </div>
        {imageUrl && (
          <div className="mb-3">
            <img
              src={imageUrl}
              alt="Header"
              className="max-w-full h-auto max-h-48 rounded-lg border object-contain bg-gray-50"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
              }}
            />
          </div>
        )}
        {comp.text && <p className="text-gray-700 text-sm">{comp.text}</p>}
      </div>
    );
  }

  // Render BODY
  if (comp.type === "BODY") {
    return (
      <div className="border rounded-lg p-4 bg-white shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <MessageSquare className="w-4 h-4 text-green-500" />
          <span className="font-semibold text-sm text-gray-700">BODY</span>
        </div>
        {comp.text && (
          <p className="text-gray-700 text-sm whitespace-pre-wrap leading-relaxed">
            {comp.text}
          </p>
        )}
      </div>
    );
  }

  // Render FOOTER
  if (comp.type === "FOOTER") {
    return (
      <div className="border rounded-lg p-4 bg-white shadow-sm">
        <div className="flex items-center gap-2 mb-2">
          <span className="font-semibold text-sm text-gray-700">FOOTER</span>
        </div>
        {comp.text && <p className="text-gray-500 text-xs">{comp.text}</p>}
      </div>
    );
  }

  // Render BUTTONS
  if (comp.type === "BUTTONS" && comp.buttons) {
    return (
      <div className="border rounded-lg p-4 bg-white shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <span className="font-semibold text-sm text-gray-700">BUTTONS</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {comp.buttons.map((btn: any, bidx: number) => (
            <div
              key={bidx}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#00b2b8]/10 text-[#00b2b8] rounded-full text-xs font-medium border border-[#00b2b8]/20"
            >
              {btn.type === "PHONE_NUMBER" && <Phone className="w-3 h-3" />}
              {btn.type === "URL" && <ExternalLink className="w-3 h-3" />}
              {btn.type === "QUICK_REPLY" && <MessageSquare className="w-3 h-3" />}
              {btn.text}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Default fallback for unknown types
  return (
    <div className="border rounded-lg p-4 bg-white shadow-sm">
      <div className="font-semibold text-sm mb-2 text-gray-700">{comp.type}</div>
      {comp.text && <p className="text-gray-700 text-sm">{comp.text}</p>}
      {comp.example && (
        <pre className="bg-gray-100 rounded p-2 text-xs text-gray-600 overflow-x-auto mt-2">
          {JSON.stringify(comp.example, null, 2)}
        </pre>
      )}
    </div>
  );
};

async function fetchTemplates() {
  const response = await api.get("/templates/meta", {
    headers: { accept: "application/json" },
  });
  return response.data;
}

const ITEMS_PER_PAGE = 10;

export default function Templates() {
  const navigate = useNavigate();
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const { toast } = useToast();
  const [deleting, setDeleting] = useState<string | null>(null);
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["templates"],
    queryFn: fetchTemplates,
  });

  // Pagination logic
  const templates = data?.data || [];
  const totalPages = Math.ceil(templates.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedTemplates = templates.slice(startIndex, endIndex);

  // Reset to page 1 when templates change
  React.useEffect(() => {
    if (templates.length > 0 && currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [templates.length, totalPages, currentPage]);

  const handleDelete = async (templateName: string) => {
    setDeleting(templateName);
    try {
      await templatesApi.deleteTemplate(templateName);
      toast({
        title: "Template deleted",
        description: `Template '${templateName}' was deleted successfully!`,
      });
      refetch();
    } catch (err: any) {
      toast({
        title: "Delete failed",
        description: err.message || "Failed to delete template.",
        variant: "destructive",
      });
    } finally {
      setDeleting(null);
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    setExpandedIndex(null); // Close expanded items when changing pages
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <AppLayout>
      <div className="container mx-auto px-3 sm:px-4 md:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900">Message Templates</h1>
            <p className="text-sm sm:text-base text-gray-500 mt-1">Manage your WhatsApp message templates</p>
          </div>
          <Button 
            onClick={() => navigate("/templates/create")}
            className="bg-[#00b2b8] text-white hover:bg-[#00949a] w-full sm:w-auto text-sm sm:text-base"
          >
            Create Template
          </Button>
        </div>

        {/* Templates Table/Cards */}
        <div className="bg-white rounded-lg sm:rounded-xl shadow p-3 sm:p-4 md:p-6">
          {isLoading && (
            <div className="text-center py-8 sm:py-12">
              <p className="text-gray-500 text-sm sm:text-base">Loading templates...</p>
            </div>
          )}
          {error && (
            <div className="text-center py-8 sm:py-12">
              <p className="text-red-500 text-sm sm:text-base">Failed to load templates.</p>
            </div>
          )}
          {!isLoading && !error && templates.length === 0 && (
            <div className="text-center py-8 sm:py-12">
              <p className="text-gray-500 text-sm sm:text-base">No templates found. Create your first template to get started.</p>
            </div>
          )}
          {!isLoading && !error && templates.length > 0 && (
            <>
              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead>
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Language</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-100">
                    {paginatedTemplates.map((template: any, idx: number) => {
                      const globalIndex = startIndex + idx;
                      return (
                        <React.Fragment key={template.name}>
                          <tr className="hover:bg-gray-50 transition-colors">
                            <td className="px-4 py-3 font-medium text-gray-900 text-sm">{template.name}</td>
                            <td className="px-4 py-3 text-gray-700 text-sm">{template.language}</td>
                            <td className="px-4 py-3">
                              <span className={
                                template.status === "APPROVED"
                                  ? "bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-medium"
                                  : "bg-gray-100 text-gray-800 px-2 py-1 rounded text-xs font-medium"
                              }>
                                {template.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-gray-700 text-sm">{template.category}</td>
                            <td className="px-4 py-3 text-right">
                              <div className="flex gap-2 justify-end">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setExpandedIndex(expandedIndex === globalIndex ? null : globalIndex)}
                                  className="text-xs"
                                >
                                  {expandedIndex === globalIndex ? "Hide" : "View"} Components
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => navigate(`/templates/edit/${template.name}`, { state: { template } })}
                                  className="text-xs"
                                  title="Edit template (creates a copy)"
                                >
                                  <Pencil className="w-4 h-4 text-blue-500" />
                                </Button>
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      disabled={deleting === template.name}
                                      className="text-xs"
                                    >
                                      {deleting === template.name ? "Deleting..." : <Trash2 className="w-4 h-4 text-red-500" />}
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Delete Template</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        Are you sure you want to delete the template '{template.name}'? This action cannot be undone.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() => handleDelete(template.name)}
                                        disabled={deleting === template.name}
                                      >
                                        Delete
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </div>
                            </td>
                          </tr>
                          {expandedIndex === globalIndex && (
                            <tr>
                              <td colSpan={5} className="bg-gray-50 px-4 py-4">
                                <div className="grid gap-3 md:grid-cols-2">
                                  {template.components.map((comp: any, cidx: number) => (
                                    <TemplateComponentDisplay key={cidx} comp={comp} />
                                  ))}
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card View */}
              <div className="md:hidden space-y-4">
                {paginatedTemplates.map((template: any, idx: number) => {
                  const globalIndex = startIndex + idx;
                  return (
                    <div key={template.name} className="border rounded-lg p-4 bg-white shadow-sm">
                      <div className="space-y-3">
                        <div>
                          <h3 className="font-semibold text-gray-900 text-base">{template.name}</h3>
                          <p className="text-sm text-gray-500 mt-1">{template.category}</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <div className="text-xs text-gray-600">
                            <span className="font-medium">Language:</span> {template.language}
                          </div>
                          <span className={
                            template.status === "APPROVED"
                              ? "bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-medium"
                              : "bg-gray-100 text-gray-800 px-2 py-1 rounded text-xs font-medium"
                          }>
                            {template.status}
                          </span>
                        </div>
                        <div className="flex gap-2 pt-2 border-t">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setExpandedIndex(expandedIndex === globalIndex ? null : globalIndex)}
                            className="flex-1 text-xs"
                          >
                            {expandedIndex === globalIndex ? "Hide" : "View"} Components
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => navigate(`/templates/edit/${template.name}`, { state: { template } })}
                            className="text-xs"
                            title="Edit template"
                          >
                            <Pencil className="w-4 h-4 text-blue-500" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={deleting === template.name}
                                className="text-xs"
                              >
                                {deleting === template.name ? "Deleting..." : <Trash2 className="w-4 h-4 text-red-500" />}
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Template</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete the template '{template.name}'? This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDelete(template.name)}
                                  disabled={deleting === template.name}
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                        {expandedIndex === globalIndex && (
                          <div className="pt-3 border-t space-y-3">
                            {template.components.map((comp: any, cidx: number) => (
                              <TemplateComponentDisplay key={cidx} comp={comp} />
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-4 sm:mt-6 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 pt-4 border-t">
                  <div className="text-sm text-gray-700">
                    Showing <span className="font-medium">{startIndex + 1}</span> to{" "}
                    <span className="font-medium">{Math.min(endIndex, templates.length)}</span> of{" "}
                    <span className="font-medium">{templates.length}</span> templates
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(currentPage - 1)}
                      disabled={currentPage === 1}
                      className="text-xs sm:text-sm"
                    >
                      <ChevronLeft className="w-4 h-4 mr-1" />
                      Previous
                    </Button>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => {
                        // Show first page, last page, current page, and pages around current
                        if (
                          page === 1 ||
                          page === totalPages ||
                          (page >= currentPage - 1 && page <= currentPage + 1)
                        ) {
                          return (
                            <Button
                              key={page}
                              variant={currentPage === page ? "default" : "outline"}
                              size="sm"
                              onClick={() => handlePageChange(page)}
                              className={`text-xs sm:text-sm min-w-[2rem] ${
                                currentPage === page
                                  ? "bg-[#00b2b8] text-white hover:bg-[#00949a]"
                                  : ""
                              }`}
                            >
                              {page}
                            </Button>
                          );
                        } else if (
                          page === currentPage - 2 ||
                          page === currentPage + 2
                        ) {
                          return <span key={page} className="px-2 text-gray-500">...</span>;
                        }
                        return null;
                      })}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      className="text-xs sm:text-sm"
                    >
                      Next
                      <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </AppLayout>
  );
} 