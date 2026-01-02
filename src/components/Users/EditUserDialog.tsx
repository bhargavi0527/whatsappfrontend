import React from 'react';
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { api } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { log } from 'console';

const formSchema = z.object({
  email: z.string().email("Invalid email address"),
  first_name: z.string().min(2, "First name must be at least 2 characters"),
  last_name: z.string().min(2, "Last name must be at least 2 characters"),
  phone_number: z.string()
    .min(10, "Phone number must be at least 10 digits")
    .regex(/^[0-9]+$/, "Phone number must contain only digits"),
  role: z.enum(["SUPER_ADMIN", "ORG_ADMIN", "AGENT"]),
});

interface EditUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: {
    id: string;
    email: string;
    first_name: string;
    last_name: string;
    phone_number: string;
    role?: string;
  };
  onSuccess?: () => void;
}

export function EditUserDialog({ open, onOpenChange, user, onSuccess }: EditUserDialogProps) {
  const { toast } = useToast();
  const { user: currentUser } = useAuth();
  const [isLoading, setIsLoading] = React.useState(false);
  
  // Check if current user is an agent
  const isAgent = currentUser?.role === 'AGENT';

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      phone_number: user.phone_number,
      role: (user.role === 'SUPER_ADMIN' || user.role === 'ORG_ADMIN' || user.role === 'ADMIN' || user.role === 'AGENT') ? (user.role === 'ADMIN' ? 'ORG_ADMIN' : user.role) : 'AGENT',
    },
  });

  const onSubmit = async (data: z.infer<typeof formSchema>) => {
    console.log("Form submitted with data:", data);
    console.log("User ID:", user.id);
    
    setIsLoading(true);
    try {
      const payload: any = {
        first_name: data.first_name,
        last_name: data.last_name,
        phone_number: data.phone_number,
        email: data.email,
      };
      
      // Only include role if current user is not an agent (admins can change roles)
      if (!isAgent) {
        payload.role = data.role;
      }
      
      console.log("Sending payload:", payload);
      console.log("API URL:", `/user/${user.id}`);
      
      const response = await api.put(`/user/${user.id}`, payload);
      console.log("API Response:", response);

      if (response.status === 200) {
        toast({
          title: "Success",
          description: "Profile updated successfully",
          variant: "default",
        });
        onOpenChange(false);
        onSuccess?.();
      }
    } catch (error: any) {
      console.error("Error updating user:", error);
      console.error("Error response:", error.response);
      
      toast({
        title: "Error",
        description: error.response?.data?.detail || "Failed to update profile",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Add form state logging
  React.useEffect(() => {
    const subscription = form.watch((value) => {
      console.log("Form values changed:", value);
    });
    return () => subscription.unsubscribe();
  }, [form.watch]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="text-[#00b2bb]">Edit Profile</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="first_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>First Name</FormLabel>
                    <FormControl>
                      <Input {...field} disabled={isLoading} className="focus:ring-[#00b2bb] focus:border-[#00b2bb]" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="last_name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Last Name</FormLabel>
                    <FormControl>
                      <Input {...field} disabled={isLoading} className="focus:ring-[#00b2bb] focus:border-[#00b2bb]" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input type="email" {...field} disabled={isLoading} className="focus:ring-[#00b2bb] focus:border-[#00b2bb]" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="phone_number"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone Number</FormLabel>
                  <FormControl>
                    <Input 
                      {...field} 
                      disabled={isLoading}
                      placeholder="9876543210"
                      className="focus:ring-[#00b2bb] focus:border-[#00b2bb]"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Only show role field if current user is not an agent */}
            {!isAgent && (
              <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Role</FormLabel>
                    <FormControl>
                      <select {...field} disabled={isLoading} className="w-full border rounded px-3 py-2 focus:ring-[#00b2bb] focus:border-[#00b2bb]">
                        <option value="SUPER_ADMIN">Super Admin</option>
                        <option value="ORG_ADMIN">Organization Admin</option>
                        <option value="AGENT">Agent</option>
                      </select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            
            {/* Show role as read-only text for agents */}
            {isAgent && (
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Role</label>
                <div className="w-full border rounded px-3 py-2 bg-gray-100 text-gray-600">
                  {user.role || 'AGENT'}
                </div>
                <p className="text-xs text-gray-500">Role cannot be changed</p>
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={isLoading} 
                className="bg-[#00b2bb] hover:bg-[#0097a7] text-white"
                onClick={() => {
                  console.log("Submit button clicked");
                  console.log("Form state:", form.getValues());
                  console.log("Form errors:", form.formState.errors);
                }}
              >
                {isLoading ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
} 