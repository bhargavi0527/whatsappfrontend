import {Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger} from "@/components/ui/dialog.tsx";
import {Button} from "@/components/ui/button.tsx";
import {Input} from "@/components/ui/input.tsx";
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from "@/components/ui/select.tsx";
import React, {useState, useEffect} from "react";
import {toast} from "sonner";
import {api} from "@/lib/api.ts";

// Business WhatsApp numbers (last 10 digits) - these should not be used as customer numbers
const BUSINESS_NUMBERS = [
    "8297882978",  // +91 82978 82978
    "7617613030",  // +91 76176 13030
    "7729992376",  // Lead appointment number
];

// Business numbers for assignment dropdown
const BUSINESS_NUMBERS_FOR_ASSIGNMENT = [
    { value: "917297882978", label: "+91 82978 82978" },
    { value: "917617613030", label: "+91 76176 13030" },
    { value: "917729992376", label: "+91 77299 92376" },
];

const isBusinessNumber = (waId: string): boolean => {
    // Extract last 10 digits from wa_id
    const digits = waId.replace(/\D/g, "");
    const last10 = digits.slice(-10);
    return BUSINESS_NUMBERS.includes(last10);
};

export const CreateClient = ()=>{
    const [open, setOpen] = useState(false);
    const [newName, setNewName] = useState("");
    const [newWaId, setNewWaId] = useState("");
    const [assignedBusinessNumbers, setAssignedBusinessNumbers] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);

    const handleCreateClient = async () => {
        if (!newName.trim() || !newWaId.trim()) {
            toast.error("Please enter both name and WhatsApp Number");
            return;
        }
        
        // Validate that it's not a business number
        if (isBusinessNumber(newWaId)) {
            toast.error("This is a business WhatsApp number. Please enter the customer's WhatsApp number instead.");
            return;
        }
        
        setLoading(true);
        try {
            const payload: any = { wa_id: newWaId, name: newName };
            if (assignedBusinessNumbers.length > 0) {
                payload.assigned_business_numbers = assignedBusinessNumbers;
            }
            await api.post("/customer/", payload);
            toast.success("Client created successfully");
            setOpen(false);
            setNewName("");
            setNewWaId("");
            setAssignedBusinessNumbers([]);
        } catch (error: any) {
            toast.error(error?.response?.data?.detail || "Failed to create client");
        } finally {
            setLoading(false);
        }
    };
    return  <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
            <Button className="ml-2" variant="outline" size="sm" onClick={() => setOpen(true)}>
                New Client
            </Button>
        </DialogTrigger>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Create New Client</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
                <Input
                    placeholder="Name"
                    value={newName}
                    onChange={e => setNewName(e.target.value)}
                    disabled={loading}
                />
                <Input
                    placeholder="WhatsApp Number"
                    value={newWaId}
                    onChange={e => setNewWaId(e.target.value)}
                    disabled={loading}
                />
                <p className="text-xs text-gray-500">
                    Enter the customer's WhatsApp number (not the business number)
                </p>
                <div className="space-y-2">
                    <label className="text-sm font-medium">Assign Business Numbers (Optional)</label>
                    <div className="space-y-2 border rounded-md p-3 max-h-48 overflow-y-auto">
                        {BUSINESS_NUMBERS_FOR_ASSIGNMENT.map((num) => (
                            <label key={num.value} className="flex items-center space-x-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={assignedBusinessNumbers.includes(num.value)}
                                    onChange={(e) => {
                                        if (e.target.checked) {
                                            setAssignedBusinessNumbers([...assignedBusinessNumbers, num.value]);
                                        } else {
                                            setAssignedBusinessNumbers(assignedBusinessNumbers.filter(n => n !== num.value));
                                        }
                                    }}
                                    disabled={loading}
                                    className="rounded"
                                />
                                <span className="text-sm">{num.label}</span>
                            </label>
                        ))}
                    </div>
                    <p className="text-xs text-gray-500">
                        Select one or more business numbers to assign to this client (up to 3)
                    </p>
                </div>
                <Button 
                    onClick={handleCreateClient} 
                    disabled={loading} 
                    className="w-full bg-[#00b2bb] hover:bg-[#0099a3] text-white"
                >
                    {loading ? "Creating..." : "Create Client"}
                </Button>
            </div>
        </DialogContent>
    </Dialog>
}