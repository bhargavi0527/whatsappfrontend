import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AppLayout } from "@/components/Layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
  Phone,
  Clock3,
  CalendarClock,
} from "lucide-react";
import { flowsApi, BusinessFlowRoute } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

interface FlowSummary {
  total: number;
  enabled: number;
  disabled: number;
}

export default function Flows() {
  const { toast } = useToast();
  const [flows, setFlows] = useState<BusinessFlowRoute[]>([]);
  const [summary, setSummary] = useState<FlowSummary>({ total: 0, enabled: 0, disabled: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [scheduleFlow, setScheduleFlow] = useState<BusinessFlowRoute | null>(null);
  const [scheduleStart, setScheduleStart] = useState("");
  const [scheduleEnd, setScheduleEnd] = useState("");
  const [savingSchedule, setSavingSchedule] = useState(false);

  const calculateSummary = useCallback((items: BusinessFlowRoute[]): FlowSummary => {
    const total = items.length;
    const enabled = items.filter((item) => item.is_live_now ?? item.is_enabled).length;
    return { total, enabled, disabled: Math.max(total - enabled, 0) };
  }, []);

  const applyFlowUpdate = useCallback(
    (updatedFlow: BusinessFlowRoute) => {
      setFlows((prev) => {
        const next = prev.map((item) => (item.id === updatedFlow.id ? updatedFlow : item));
        setSummary(calculateSummary(next));
        return next;
      });
    },
    [calculateSummary]
  );

  const toLocalInputValue = (isoValue?: string | null) => {
    if (!isoValue) return "";
    const date = new Date(isoValue);
    const offset = date.getTimezoneOffset();
    const local = new Date(date.getTime() - offset * 60000);
    return local.toISOString().slice(0, 16);
  };

  const formatISTDate = (primary?: string | null, fallback?: string | null) => {
    const source = primary ?? fallback;
    if (!source) return null;
    const normalized = /[zZ]|[+-]\d{2}:\d{2}/.test(source) ? source : `${source}Z`;
    try {
      return new Date(normalized).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        hour12: false,
      });
    } catch {
      return source;
    }
  };

  const openScheduleDialog = (flow: BusinessFlowRoute) => {
    setScheduleFlow(flow);
    setScheduleStart(toLocalInputValue(flow.auto_enable_from_ist ?? flow.auto_enable_from));
    setScheduleEnd(toLocalInputValue(flow.auto_enable_to_ist ?? flow.auto_enable_to));
  };

  const closeScheduleDialog = () => {
    setScheduleFlow(null);
    setScheduleStart("");
    setScheduleEnd("");
    setSavingSchedule(false);
  };

  const fetchFlows = async () => {
    setRefreshing(true);
    try {
      const response = await flowsApi.listRoutes();
      const list = response.data ?? [];
      setFlows(list);
      setSummary(response.counts ?? calculateSummary(list));
    } catch (error: any) {
      console.error("Failed to fetch flows", error);
      toast({
        title: "Unable to load flows",
        description: error?.message ?? "Please try again in a moment.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    fetchFlows();
  }, []);

  const handleToggle = async (flow: BusinessFlowRoute, nextValue: boolean) => {
    setUpdatingId(flow.id);
    try {
      const updated = await flowsApi.toggleRoute(flow.id, nextValue);
      applyFlowUpdate(updated);
      toast({
        title: `${updated.flow_name} ${nextValue ? "enabled" : "disabled"}`,
        description: updated.is_live_now
          ? `${updated.display_number} automation is live.`
          : `${updated.display_number} automation is paused.`,
      });
    } catch (error: any) {
      console.error("Failed to toggle flow", error);
      toast({
        title: "Update failed",
        description: error?.response?.data?.detail ?? error?.message ?? "Unable to update flow state.",
        variant: "destructive",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const statusBadges = useMemo(
    () => [
      { label: "Total Flows", value: summary.total, variant: "outline" as const },
      { label: "Enabled", value: summary.enabled, variant: "success" as const },
      { label: "Disabled", value: summary.disabled, variant: "destructive" as const },
    ],
    [summary]
  );

  const handleScheduleSave = async () => {
    if (!scheduleFlow) return;
    if (!scheduleStart || !scheduleEnd) {
      toast({
        title: "Missing schedule",
        description: "Please provide both start and end times.",
        variant: "destructive",
      });
      return;
    }
    const startDate = new Date(scheduleStart);
    const endDate = new Date(scheduleEnd);
    if (endDate <= startDate) {
      toast({
        title: "Invalid range",
        description: "End time must be later than the start time.",
        variant: "destructive",
      });
      return;
    }
    setSavingSchedule(true);
    try {
      const payload = {
        auto_enable_from: startDate.toISOString(),
        auto_enable_to: endDate.toISOString(),
      };
      const updated = await flowsApi.updateRoute(scheduleFlow.id, payload);
      applyFlowUpdate(updated);
      toast({
        title: "Schedule saved",
        description: `Auto-enable window set for ${updated.display_number}.`,
      });
      closeScheduleDialog();
    } catch (error: any) {
      console.error("Failed to save schedule", error);
      toast({
        title: "Could not save schedule",
        description: error?.response?.data?.detail ?? error?.message ?? "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleClearSchedule = async (flow: BusinessFlowRoute) => {
    setUpdatingId(flow.id);
    try {
      const updated = await flowsApi.updateRoute(flow.id, { clear_schedule: true });
      applyFlowUpdate(updated);
      toast({
        title: "Schedule cleared",
        description: `${flow.display_number} will now follow manual toggles only.`,
      });
    } catch (error: any) {
      console.error("Failed to clear schedule", error);
      toast({
        title: "Unable to clear schedule",
        description: error?.response?.data?.detail ?? error?.message ?? "Please try again.",
        variant: "destructive",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const renderFlowCard = (flow: BusinessFlowRoute) => {
    const isLive = flow.is_live_now ?? flow.is_enabled;
    const autoActive = flow.auto_window_active;
    return (
      <Card key={flow.id} className="border border-slate-200 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle className="text-base md:text-lg flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              {flow.flow_name}
            </CardTitle>
            <p className="text-sm text-slate-500 flex items-center gap-1 mt-1">
              <Phone className="h-3.5 w-3.5" />
              {flow.display_number} ({flow.phone_number_id})
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex flex-col items-end">
              <span className={`text-sm font-medium ${isLive ? "text-emerald-600" : "text-rose-600"}`}>
                {autoActive ? "Auto Live" : isLive ? "Live" : "Disabled"}
              </span>
              {!flow.is_enabled && autoActive && (
                <span className="text-[11px] text-slate-500">Manual toggle off (auto window active)</span>
              )}
            </div>
            <Switch
              checked={flow.is_enabled}
              disabled={updatingId === flow.id}
              onCheckedChange={(checked) => handleToggle(flow, checked)}
            />
          </div>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-slate-600">
          {flow.description && <p>{flow.description}</p>}
          <Separator />
          <div className="flex flex-wrap gap-3 text-xs text-slate-500">
            <div>
              <span className="uppercase tracking-wide text-[11px] text-slate-400">Flow ID</span>
              <p className="font-medium text-slate-600">{flow.flow_key}</p>
            </div>
            <div>
              <span className="uppercase tracking-wide text-[11px] text-slate-400">Priority</span>
              <p className="font-medium text-slate-600">#{flow.priority}</p>
            </div>
            <div>
              <span className="uppercase tracking-wide text-[11px] text-slate-400">Last Updated</span>
              <p className="font-medium text-slate-600">
                {formatISTDate(flow.updated_at_ist, flow.updated_at) ?? "—"} IST
              </p>
            </div>
          </div>
          <Separator />
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant={autoActive ? "outline" : "secondary"}
                className="flex items-center gap-1"
              >
                <Clock3 className="h-3 w-3" />
                Auto-enable window
              </Badge>
              {autoActive && (
                <Badge className="flex items-center gap-1 border border-emerald-200 bg-emerald-50 text-emerald-700">
                  <CalendarClock className="h-3 w-3" />
                  Active now
                </Badge>
              )}
            </div>
            {flow.auto_enable_from && flow.auto_enable_to ? (
              <p className="text-xs text-slate-500">
                {formatISTDate(flow.auto_enable_from_ist, flow.auto_enable_from)} IST →{" "}
                {formatISTDate(flow.auto_enable_to_ist, flow.auto_enable_to)} IST
              </p>
            ) : (
              <p className="text-xs text-slate-500">No schedule configured</p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => openScheduleDialog(flow)}
                disabled={updatingId === flow.id}
              >
                Schedule window
              </Button>
              {flow.auto_enable_from && flow.auto_enable_to && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleClearSchedule(flow)}
                  disabled={updatingId === flow.id}
                >
                  Clear window
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <AppLayout>
      <div className="p-4 md:p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-slate-800">Business Flows</h1>
            <p className="text-sm text-slate-500">
              Control automation per WhatsApp business number. Disable a flow to switch customers to manual handling instantly.
            </p>
          </div>
          <Button variant="outline" onClick={fetchFlows} disabled={refreshing}>
            {refreshing ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Refreshing
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4 mr-2" /> Refresh
              </>
            )}
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {statusBadges.map((item) => (
            <Card key={item.label} className="border border-slate-100">
              <CardContent className="py-4">
                <p className="text-xs uppercase tracking-wide text-slate-500">{item.label}</p>
                <p className="text-2xl font-semibold text-slate-800">{item.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-24 text-slate-500">
            <Loader2 className="h-5 w-5 mr-2 animate-spin" />
            Loading flows...
          </div>
        ) : flows.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center space-y-3">
              <AlertTriangle className="h-10 w-10 mx-auto text-amber-500" />
              <p className="text-slate-600 font-medium">No flows configured</p>
              <p className="text-sm text-slate-500">Add business numbers in the backend to manage them here.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">{flows.map(renderFlowCard)}</div>
        )}
      </div>
      <Dialog open={Boolean(scheduleFlow)} onOpenChange={(open) => (!open ? closeScheduleDialog() : null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {scheduleFlow ? `Schedule auto-enable for ${scheduleFlow.display_number}` : "Schedule window"}
            </DialogTitle>
            <DialogDescription>
              Flows inside the scheduled window automatically run even if the manual toggle is disabled.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="schedule-start">Starts at</Label>
              <Input
                id="schedule-start"
                type="datetime-local"
                value={scheduleStart}
                onChange={(e) => setScheduleStart(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="schedule-end">Ends at</Label>
              <Input
                id="schedule-end"
                type="datetime-local"
                value={scheduleEnd}
                onChange={(e) => setScheduleEnd(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeScheduleDialog}>
              Cancel
            </Button>
            <Button onClick={handleScheduleSave} disabled={savingSchedule}>
              {savingSchedule ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Saving
                </>
              ) : (
                "Save window"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}

