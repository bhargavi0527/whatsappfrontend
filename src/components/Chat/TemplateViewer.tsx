import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "../ui/button";
import { LayoutTemplate } from "lucide-react";
import { DialogHeader } from "../ui/dialog";

const TemplateViewer = ({template_name}: {template_name: string}) => {
  return <Dialog>
    <DialogTrigger asChild>
        <Button variant="outline">
            <LayoutTemplate /> {template_name}
        </Button>
    </DialogTrigger>
    <DialogContent>
        <DialogHeader>
            <DialogTitle>{template_name}</DialogTitle>
        </DialogHeader>
    </DialogContent>
  </Dialog>
};

export default TemplateViewer;