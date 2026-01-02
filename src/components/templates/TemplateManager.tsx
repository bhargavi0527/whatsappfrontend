import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { CreateTemplateForm } from "@/components/templates/CreateTemplateForm";
import { PlusCircle } from "lucide-react";

interface Template {
  id: string;
  name: string;
  category: string;
  status: "APPROVED" | "PENDING" | "REJECTED";
  last_updated: string;
}

const dummyTemplates: Template[] = [
  {
    id: "1",
    name: "order_confirmation",
    category: "UTILITY",
    status: "APPROVED",
    last_updated: "2023-10-26T10:00:00Z",
  },
  {
    id: "2",
    name: "shipping_update",
    category: "UTILITY",
    status: "PENDING",
    last_updated: "2023-10-25T15:30:00Z",
  },
  {
    id: "3",
    name: "new_promo_q4",
    category: "MARKETING",
    status: "REJECTED",
    last_updated: "2023-10-24T12:00:00Z",
  },
  {
    id: "4",
    name: "password_reset",
    category: "AUTHENTICATION",
    status: "APPROVED",
    last_updated: "2023-09-15T11:00:00Z",
  },
];

function StatusBadge({ status }: { status: Template["status"] }) {
  const styles: any = {
    APPROVED: "bg-green-100 text-green-700",
    PENDING: "bg-yellow-100 text-yellow-700",
    REJECTED: "bg-red-100 text-red-700",
  };
  return <Badge className={`${styles[status]}`}>{status}</Badge>;
}

function TemplateManager() {
  const queryClient = useQueryClient();
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  const {
    data: templates,
    isLoading,
    error,
  } = useQuery<Template[]>({
    queryKey: ["templates"],
    queryFn: () => {
      // NOTE: Returning dummy data for UI development.
      // TODO: Replace this with a real API call.
      // const response = await api.get("/templates/");
      // return response.data;
      return Promise.resolve(dummyTemplates);
    },
  });

  const handleCreationFinished = () => {
    setIsCreateDialogOpen(false);
    queryClient.invalidateQueries({ queryKey: ["templates"] });
  };

  return (
    <Card className="border border-gray-100 shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Message Templates</CardTitle>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="flex items-center gap-2">
              <PlusCircle className="h-4 w-4" />
              Create New Template
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Message Template</DialogTitle>
            </DialogHeader>
            <CreateTemplateForm onFinished={handleCreationFinished} />
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Last Updated</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center">
                  Loading...
                </TableCell>
              </TableRow>
            ) : error ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center text-red-500">
                  Failed to load templates.
                </TableCell>
              </TableRow>
            ) : (
              templates?.map((template) => (
                <TableRow key={template.id}>
                  <TableCell className="font-medium">{template.name}</TableCell>
                  <TableCell>{template.category}</TableCell>
                  <TableCell>
                    <StatusBadge status={template.status} />
                  </TableCell>
                  <TableCell>
                    {new Date(template.last_updated).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

export default TemplateManager;
