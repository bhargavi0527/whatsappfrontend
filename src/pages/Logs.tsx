import React, { useState, useEffect, useMemo } from 'react';
import { AppLayout } from '../components/Layout/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Loader2, Search, Filter, RefreshCw, ChevronDown, ChevronUp, AlertCircle, Users, CheckCircle, Clock, ExternalLink, Download, BarChart2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { flowLogsApi, FlowLog, api, LeadStatistics, LeadCountsResponse } from "@/lib/api";

// Map step names to user-friendly labels
function getStepLabel(step: string | null | undefined): string {
  if (!step) return 'N/A';
  
  const stepLower = step.toLowerCase().trim();
  
  const stepMapping: Record<string, string> = {
    'entry': 'Entry / Welcome',
    'result': 'Completed',
    'follow_up_1_sent': 'Follow-Up 1 Sent',
    'follow_up_2_sent': 'Follow-Up 2 Sent',
    'city_selection': 'City Selection',
    'treatment': 'Treatment Selected',
    'treatment_selection': 'Treatment Selection',
    'concern_list': 'Concern List',
    'last_step': 'Last Step',
    'clinic_selection': 'Clinic Selection',
    'time_slot_selection': 'Time Slot Selection',
    'user_details': 'User Details',
    'callback_confirmation': 'Callback Confirmation',
    'auto_welcome': 'Auto Welcome',
    'welcome_response': 'Welcome Response',
  };
  
  // Check exact match first
  if (stepMapping[stepLower]) {
    return stepMapping[stepLower];
  }
  
  // Check partial matches for dynamic steps
  if (stepLower.includes('city')) return 'City Selection';
  if (stepLower.includes('treatment') || stepLower.includes('concern')) return 'Treatment Selection';
  if (stepLower.includes('clinic') || stepLower.includes('location')) return 'Clinic Selection';
  if (stepLower.includes('time') || stepLower.includes('slot')) return 'Time Slot Selection';
  if (stepLower.includes('user') || stepLower.includes('details')) return 'User Details';
  if (stepLower.includes('callback')) return 'Callback Confirmation';
  if (stepLower.includes('welcome')) return 'Welcome';
  if (stepLower.includes('follow')) return 'Follow-Up';
  
  // Return original step name with title case
  return step.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

// Utility function to parse JSON from description
function parseJsonFromDescription(description: string | null): { isJson: boolean; parsed: any; raw: string } {
    if (!description) return { isJson: false, parsed: null, raw: '' };
    
    // First, try to find JSON after "API Error XXX:" pattern
    const apiErrorMatch = description.match(/API Error \d+:\s*(\{[\s\S]*\}|\[[\s\S]*\])/);
    if (apiErrorMatch && apiErrorMatch[1]) {
      try {
        const parsed = JSON.parse(apiErrorMatch[1]);
        return { isJson: true, parsed, raw: apiErrorMatch[1] };
      } catch {
        // Try to clean up the JSON string (remove extra whitespace/newlines)
        try {
          const cleaned = apiErrorMatch[1].trim();
          const parsed = JSON.parse(cleaned);
          return { isJson: true, parsed, raw: cleaned };
        } catch {
          // Continue to other methods
        }
      }
    }
    
    // Try to find JSON after "Error:" pattern
    const errorMatch = description.match(/Error:\s*(\{[\s\S]*\}|\[[\s\S]*\])/);
    if (errorMatch && errorMatch[1]) {
      try {
        const parsed = JSON.parse(errorMatch[1]);
        return { isJson: true, parsed, raw: errorMatch[1] };
      } catch {
        try {
          const cleaned = errorMatch[1].trim();
          const parsed = JSON.parse(cleaned);
          return { isJson: true, parsed, raw: cleaned };
        } catch {
          // Continue
        }
      }
    }
    
    // Try to find any JSON object or array in the description
    const jsonMatch = description.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0]);
        return { isJson: true, parsed, raw: jsonMatch[0] };
      } catch {
        // Try to extract just the JSON part if there's text before/after
        try {
          const cleaned = jsonMatch[0].trim();
          const parsed = JSON.parse(cleaned);
          return { isJson: true, parsed, raw: cleaned };
        } catch {
          // If it's a string that looks like JSON but has extra content, try to extract
          // Look for the first { or [ and try to find matching closing bracket
          const startIdx = description.indexOf('{') !== -1 ? description.indexOf('{') : description.indexOf('[');
          if (startIdx !== -1) {
            let braceCount = 0;
            let bracketCount = 0;
            let endIdx = startIdx;
            const startChar = description[startIdx];
            
            if (startChar === '{') braceCount = 1;
            else bracketCount = 1;
            
            for (let i = startIdx + 1; i < description.length; i++) {
              if (description[i] === '{') braceCount++;
              else if (description[i] === '}') braceCount--;
              else if (description[i] === '[') bracketCount++;
              else if (description[i] === ']') bracketCount--;
              
              if (braceCount === 0 && bracketCount === 0) {
                endIdx = i;
                break;
              }
            }
            
            if (endIdx > startIdx) {
              try {
                const extracted = description.substring(startIdx, endIdx + 1);
                const parsed = JSON.parse(extracted);
                return { isJson: true, parsed, raw: extracted };
              } catch {
                // Give up
              }
            }
          }
        }
      }
    }
    
    // Last attempt: try parsing the whole description as JSON
    try {
      const parsed = JSON.parse(description.trim());
      return { isJson: true, parsed, raw: description.trim() };
    } catch {
      return { isJson: false, parsed: null, raw: description };
    }
}

function parseJsonStringValue(value: string | null): { isJson: boolean; parsed: any; raw: string } {
  if (!value) {
    return { isJson: false, parsed: null, raw: '' };
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return { isJson: false, parsed: null, raw: '' };
  }

  try {
    const parsed = JSON.parse(trimmed);
    return { isJson: true, parsed, raw: trimmed };
  } catch {
    return { isJson: false, parsed: null, raw: trimmed };
  }
}

type StructuredRawResult = {
  parsed: any;
  source: 'normalized-json' | 'key-value' | 'text';
};

function normalizeKey(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+([a-z0-9])/g, (_, char: string) => char.toUpperCase())
    .replace(/[^a-z0-9]/g, '');
}

function structureRawResponse(raw: string): StructuredRawResult | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const attempts: string[] = [trimmed];
  const looksLikeObject = /^[{\[]/.test(trimmed) && /[}\]]$/.test(trimmed);
  if (looksLikeObject) {
    // Replace single quotes with double quotes as a lenient parsing attempt
    if (!trimmed.includes('"') && trimmed.includes("'")) {
      attempts.push(trimmed.replace(/'/g, '"'));
    }
    // Remove trailing commas
    attempts.push(trimmed.replace(/,\s*([}\]])/g, '$1'));
  }

  for (const attempt of attempts) {
    try {
      const parsed = JSON.parse(attempt);
      return { parsed, source: 'normalized-json' };
    } catch {
      // continue to next attempt
    }
  }

  const kvLines = trimmed.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (kvLines.length > 0 && kvLines.some((line) => line.includes(':'))) {
    const obj: Record<string, string> = {};
    let validPairs = 0;
    kvLines.forEach((line) => {
      const separatorIndex = line.indexOf(':');
      if (separatorIndex !== -1) {
        const key = normalizeKey(line.slice(0, separatorIndex));
        const value = line.slice(separatorIndex + 1).trim();
        if (key) {
          obj[key] = value;
          validPairs += 1;
        }
      }
    });
    if (validPairs > 0) {
      return { parsed: obj, source: 'key-value' };
    }
  }

  return {
    parsed: { message: trimmed },
    source: 'text',
  };
}

// Component to display JSON response in a dedicated column
function JsonResponseCell({ log, displayName, jsonData, hasError }: { log: FlowLog; displayName: string; jsonData: { isJson: boolean; parsed: any; raw: string }; hasError: boolean }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();
  const apiBaseUrl = api.defaults.baseURL?.replace(/\/$/, '') || '';
  // Only build URL for flow logs (UUID format), not for message logs (which have prefixed IDs)
  const logId = log.id?.startsWith('flow_') ? log.id.replace('flow_', '') : (log.id?.startsWith('message_') ? null : log.id);
  const logEndpointUrl = logId ? `${apiBaseUrl}/api/flow-logs/${logId}` : null;

  const hasRaw = Boolean(jsonData.raw && jsonData.raw.trim() !== "");
  const structuredFallback = React.useMemo(() => {
    if (jsonData.isJson || !hasRaw) return null;
    try {
      return structureRawResponse(jsonData.raw);
    } catch (err) {
      console.error('Failed to structure raw response', err);
      return null;
    }
  }, [jsonData, hasRaw]);

  // Extract error message from description or response
  const getErrorPreview = () => {
    if (jsonData.isJson && jsonData.parsed) {
      if (jsonData.parsed.error_description) {
        return String(jsonData.parsed.error_description).substring(0, 80);
      }
      if (jsonData.parsed.error) {
        return String(jsonData.parsed.error).substring(0, 80);
      }
      if (jsonData.parsed.message) {
        return String(jsonData.parsed.message).substring(0, 80);
      }
    }
    if (log.description) {
      // Try to extract error message from description
      const errorMatch = log.description.match(/(?:Error|Exception|Failed):\s*(.+?)(?:\n|$|{)/i);
      if (errorMatch && errorMatch[1]) {
        return errorMatch[1].trim().substring(0, 80);
      }
      // If description is short enough, show it
      if (log.description.length <= 80) {
        return log.description;
      }
      return log.description.substring(0, 80) + '...';
    }
    return 'Error occurred';
  };

  if (!jsonData.isJson && !hasRaw && !hasError) {
    return <span className="text-sm text-gray-400">No response captured</span>;
  }

  // Show preview of JSON or error message
  const previewText = jsonData.isJson 
    ? JSON.stringify(jsonData.parsed).substring(0, 60) + (JSON.stringify(jsonData.parsed).length > 60 ? '...' : '')
    : hasRaw
    ? (jsonData.raw.length > 60 ? `${jsonData.raw.substring(0, 60)}...` : jsonData.raw)
    : '';

  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 min-w-0">
        {jsonData.isJson && hasError ? (
          <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2.5">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold text-red-900 mb-1">Error</div>
                <div className="text-xs text-red-700 line-clamp-2 break-words">
                  {getErrorPreview()}
                  {(getErrorPreview().length >= 80 || (log.description && log.description.length > 80)) && '...'}
                </div>
              </div>
            </div>
          </div>
        ) : jsonData.isJson ? (
          <div className="bg-gray-50 border border-gray-200 rounded p-2">
            <pre className="text-xs text-gray-700 font-mono truncate" title={jsonData.raw}>
              {previewText}
            </pre>
          </div>
        ) : hasRaw ? (
          <div className="bg-gray-50 border border-gray-200 rounded p-2">
            <pre className="text-xs text-gray-700 font-mono truncate" title={jsonData.raw}>
              {previewText}
            </pre>
          </div>
        ) : hasError ? (
          <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2.5">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold text-red-900 mb-1">Error</div>
                <div className="text-xs text-red-700 line-clamp-2 break-words">
                  {getErrorPreview()}
                  {(getErrorPreview().length >= 80 || (log.description && log.description.length > 80)) && '...'}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <span className="text-sm text-gray-400">-</span>
        )}
      </div>
      
      {(jsonData.isJson || hasRaw || hasError) && (
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button 
              variant="outline" 
              size="sm" 
              className="h-7 px-2 text-xs flex-shrink-0"
            >
              {hasError ? (
                <>
                  <AlertCircle className="w-3 h-3 mr-1 text-red-600" />
                  View
                </>
              ) : (
                <>
                  <ChevronDown className="w-3 h-3 mr-1" />
                  View JSON
                </>
              )}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[85vh] overflow-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                {hasError && <AlertCircle className="w-5 h-5 text-red-600" />}
                {hasError ? 'Error Response Details' : 'JSON Response'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <Label className="text-sm font-semibold mb-2 block flex items-center gap-2">
                  Customer Name
                </Label>
                <div className="bg-gray-50 p-3 rounded-md text-sm text-gray-700 border border-gray-200">
                  {displayName || 'Unknown'}
                </div>
              </div>

              {/* Error Display - Professional Format */}
              {hasError && (
                <div>
                  <Label className="text-sm font-semibold mb-2 block flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-red-600" />
                    Error Details
                  </Label>
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4 space-y-3">
                    {jsonData.isJson && jsonData.parsed ? (
                      <>
                        {jsonData.parsed.error && (
                          <div>
                            <span className="text-xs font-semibold text-red-900 uppercase tracking-wide">Error Type:</span>
                            <p className="text-sm text-red-800 mt-1 font-medium">{String(jsonData.parsed.error)}</p>
                          </div>
                        )}
                        {jsonData.parsed.error_description && (
                          <div>
                            <span className="text-xs font-semibold text-red-900 uppercase tracking-wide">Description:</span>
                            <p className="text-sm text-red-700 mt-1">{String(jsonData.parsed.error_description)}</p>
                          </div>
                        )}
                        {jsonData.parsed.status && (
                          <div>
                            <span className="text-xs font-semibold text-red-900 uppercase tracking-wide">Status:</span>
                            <p className="text-sm text-red-700 mt-1">{String(jsonData.parsed.status)}</p>
                          </div>
                        )}
                        {jsonData.parsed.message && (
                          <div>
                            <span className="text-xs font-semibold text-red-900 uppercase tracking-wide">Message:</span>
                            <p className="text-sm text-red-700 mt-1">{String(jsonData.parsed.message)}</p>
                          </div>
                        )}
                      </>
                    ) : log.description ? (
                      <div>
                        <span className="text-xs font-semibold text-red-900 uppercase tracking-wide">Error Message:</span>
                        <p className="text-sm text-red-700 mt-1 whitespace-pre-wrap break-words">{log.description}</p>
                      </div>
                    ) : (
                      <div>
                        <span className="text-xs font-semibold text-red-900 uppercase tracking-wide">Error:</span>
                        <p className="text-sm text-red-700 mt-1">An error occurred during processing</p>
                      </div>
                    )}
                    {log.status_code && (
                      <div>
                        <span className="text-xs font-semibold text-red-900 uppercase tracking-wide">Status Code:</span>
                        <p className="text-sm text-red-700 mt-1 font-mono">{log.status_code}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* JSON Response */}
              {jsonData.isJson && (
                <div>
                  <Label className="text-sm font-semibold mb-2 block flex items-center gap-2">
                    {hasError ? 'Error Response (JSON)' : 'JSON Response'}
                    <Badge variant="outline" className="text-xs">
                      {Object.keys(jsonData.parsed).length} {Object.keys(jsonData.parsed).length === 1 ? 'key' : 'keys'}
                    </Badge>
                  </Label>
                  <div className={`rounded-md overflow-hidden border ${hasError ? 'bg-red-950 border-red-800' : 'bg-gray-900 border-gray-700'}`}>
                    <pre className={`p-4 overflow-auto text-xs font-mono max-h-96 ${hasError ? 'text-red-200' : 'text-green-400'}`}>
                      {JSON.stringify(jsonData.parsed, null, 2)}
                    </pre>
                  </div>
                  <div className="mt-2 flex justify-end">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(JSON.stringify(jsonData.parsed, null, 2));
                          toast({
                            title: "Copied!",
                            description: "JSON response copied to clipboard",
                          });
                        } catch (err) {
                          console.error('Failed to copy:', err);
                          toast({
                            title: "Error",
                            description: "Failed to copy JSON to clipboard",
                            variant: "destructive"
                          });
                        }
                      }}
                      className="text-xs"
                    >
                      Copy JSON
                    </Button>
                  </div>
                </div>
              )}

              {/* Structured fallback when original response is raw text */}
              {!jsonData.isJson && structuredFallback && (
                <div>
                  <Label className="text-sm font-semibold mb-2 block flex items-center gap-2">
                    JSON View
                    <Badge variant="outline" className="text-xs">
                      {structuredFallback.source === 'text' ? 'inferred' : structuredFallback.source.replace('-', ' ')}
                    </Badge>
                  </Label>
                  <div className="bg-gray-900 rounded-md overflow-hidden border border-gray-700">
                    <pre className="text-green-400 p-4 overflow-auto text-xs font-mono max-h-96">
                      {JSON.stringify(structuredFallback.parsed, null, 2)}
                    </pre>
                  </div>
                  <div className="mt-2 flex justify-end">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(JSON.stringify(structuredFallback.parsed, null, 2));
                          toast({
                            title: "Copied!",
                            description: "JSON view copied to clipboard",
                          });
                        } catch (err) {
                          console.error('Failed to copy structured JSON:', err);
                          toast({
                            title: "Error",
                            description: "Failed to copy JSON to clipboard",
                            variant: "destructive"
                          });
                        }
                      }}
                      className="text-xs"
                    >
                      Copy JSON
                    </Button>
                  </div>
                </div>
              )}

              {/* Raw Response when not JSON */}
              {!jsonData.isJson && jsonData.raw && (
                <div>
                  <Label className="text-sm font-semibold mb-2 block">Response</Label>
                  <div className="bg-gray-50 p-3 rounded-md text-xs text-gray-600 font-mono border border-gray-200 max-h-60 overflow-auto whitespace-pre-wrap">
                    {jsonData.raw}
                  </div>
                  <div className="mt-2 flex justify-end">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(jsonData.raw);
                          toast({
                            title: "Copied!",
                            description: "Response copied to clipboard",
                          });
                        } catch (err) {
                          console.error('Failed to copy:', err);
                          toast({
                            title: "Error",
                            description: "Failed to copy response to clipboard",
                            variant: "destructive"
                          });
                        }
                      }}
                      className="text-xs"
                    >
                      Copy Response
                    </Button>
                  </div>
                </div>
              )}

              {!jsonData.isJson && !jsonData.raw && (
                <div className="text-sm text-gray-500">No API response captured for this log entry.</div>
              )}

              {/* Raw Response (if different from parsed) */}
              {jsonData.isJson && jsonData.raw !== JSON.stringify(jsonData.parsed) && jsonData.raw && (
                <div>
                  <Label className="text-sm font-semibold mb-2 block">Raw Response</Label>
                  <div className="bg-gray-50 p-3 rounded-md text-xs text-gray-600 font-mono border border-gray-200 max-h-40 overflow-auto whitespace-pre-wrap">
                    {jsonData.raw}
                  </div>
                </div>
              )}

              {logEndpointUrl && (
                <div className="flex justify-end">
                  <Button variant="ghost" size="sm" asChild className="text-[#00b2bb] hover:text-[#00949a]">
                    <a href={logEndpointUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1">
                      <ExternalLink className="w-4 h-4" />
                      Open API Endpoint
                    </a>
                  </Button>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

type FlowOutcome = 'completed' | 'duplicate' | 'error' | 'followup';

const DUPLICATE_KEYWORDS = ['duplicate', 'already exists'];
const ERROR_KEYWORDS = ['error', 'fail', 'expired', 'denied', 'not authorized'];
const FOLLOWUP_KEYWORDS = ['follow-up', 'follow up', 'followup'];
const COMPLETION_KEYWORDS = ['thank you', 'lead created', 'success'];
const API_PAGE_LIMIT = 200;
const UI_PAGE_SIZE = 10;

const FLOW_TYPE_LABELS: Record<string, string> = {
  treatment: 'Marketing',
  lead_appointment: 'Meta Ad Campaign',
};

function getFlowTypeLabel(flowType: string | null | undefined) {
  if (!flowType) return 'Unknown';
  return FLOW_TYPE_LABELS[flowType] || flowType;
}

function getGroupKey(log: FlowLog) {
  return `${log.flow_type || 'Unknown'}__${log.wa_id || log.id}`;
}

function determineOutcome(logs: FlowLog[]): { outcome: FlowOutcome; label: string } {
  const sorted = [...logs].sort((a, b) => {
    const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
    const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
    return bTime - aTime;
  });

  const lastLog = sorted[0];

  const hasDuplicate = sorted.some((log) => {
    const desc = (log.description || '').toLowerCase();
    return DUPLICATE_KEYWORDS.some((keyword) => desc.includes(keyword));
  });
  if (hasDuplicate) {
    return { outcome: 'duplicate', label: lastLog.description || lastLog.step || 'Duplicate detected' };
  }

  const hasError = sorted.some((log) => {
    if ((log.status_code || 0) >= 400) return true;
    const desc = (log.description || '').toLowerCase();
    return ERROR_KEYWORDS.some((keyword) => desc.includes(keyword));
  });
  if (hasError) {
    // For errors, show a short professional label instead of the full error message
    return { outcome: 'error', label: 'Error' };
  }

  const hasCompletion = sorted.some((log) => {
    const desc = (log.description || '').toLowerCase();
    const step = (log.step || '').toLowerCase();
    const status = log.status_code || 0;
    if (status >= 200 && status < 300 && step === 'result') return true;
    return COMPLETION_KEYWORDS.some((keyword) => desc.includes(keyword));
  });
  if (hasCompletion) {
    return { outcome: 'completed', label: 'Completed' };
  }

  const hasFollowup = sorted.some((log) => {
    const step = (log.step || '').toLowerCase();
    const desc = (log.description || '').toLowerCase();
    return FOLLOWUP_KEYWORDS.some((keyword) => step.includes(keyword) || desc.includes(keyword));
  });
  if (hasFollowup) {
    return { outcome: 'followup', label: lastLog.description || lastLog.step || 'Follow-up in progress' };
  }

  // Default to error if nothing matches
  return { outcome: 'error', label: 'Error' };
}

const OUTCOME_LABELS: Record<FlowOutcome, string> = {
  completed: 'Completed',
  duplicate: 'Duplicates',
  error: 'Errors',
  followup: 'Follow-ups',
};

type AggregatedFlow = {
  key: string;
  flowType: string;
  logs: FlowLog[];
  summaryLog: FlowLog;
  outcome: FlowOutcome;
  outcomeLabel: string;
};

export default function Logs() {
  const [logs, setLogs] = useState<FlowLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStep, setSelectedStep] = useState<string>('all');
  const [selectedFlowType, setSelectedFlowType] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [selectedOutcome, setSelectedOutcome] = useState<'all' | FlowOutcome>('all');
  const [exporting, setExporting] = useState(false);
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [leadStatistics, setLeadStatistics] = useState<LeadStatistics | null>(null);
  const [leadCounts, setLeadCounts] = useState<LeadCountsResponse | null>(null);
  const [loadingStatistics, setLoadingStatistics] = useState(false);
  const { toast } = useToast();

  // Get unique steps and flow types from logs
  const [availableSteps, setAvailableSteps] = useState<string[]>([]);
  const [availableFlowTypes, setAvailableFlowTypes] = useState<string[]>([]);
  
  // Store last step for each customer (key: `${wa_id}__${flow_type}`)
  const [lastSteps, setLastSteps] = useState<Map<string, { step: string | null; reached_at?: string; fullResponse?: any }>>(new Map());
  const [loadingLastSteps, setLoadingLastSteps] = useState(false);

  const fetchLastStepsForCustomers = async (logs: FlowLog[]) => {
    try {
      setLoadingLastSteps(true);
      // Get unique wa_id + flow_type combinations
      const customerKeys = new Set<string>();
      logs.forEach((log) => {
        if (log.wa_id && log.flow_type) {
          customerKeys.add(`${log.wa_id}__${log.flow_type}`);
        }
      });

      // Get unique flow types from the logs
      const flowTypes = new Set<string>();
      logs.forEach((log) => {
        if (log.flow_type) {
          flowTypes.add(log.flow_type);
        }
      });

      // Fetch all customers with flow steps for each flow type
      const lastStepsMap = new Map<string, { step: string | null; reached_at?: string; fullResponse?: any }>();
      
      for (const flowType of flowTypes) {
        try {
          const response = await api.get(`/customer/?include_flow_step=true&flow_type=${flowType}`);
          const flowSteps = response.data.flow_steps || {};
          
          // Map the flow steps to our expected format
          Object.entries(flowSteps).forEach(([waId, stepData]: [string, any]) => {
            const key = `${waId}__${flowType}`;
            if (stepData) {
              lastStepsMap.set(key, {
                step: stepData.last_step || null,
                reached_at: stepData.reached_at,
                fullResponse: {
                  success: true,
                  last_step: stepData.last_step,
                  step_name: stepData.step_name,
                  reached_at: stepData.reached_at,
                  customer_name: stepData.customer_name
                }
              });
            }
          });
        } catch (error) {
          console.error(`Error fetching flow steps for flow type ${flowType}:`, error);
        }
      }

      // For any customer keys that weren't found in the flow steps, set them to null
      customerKeys.forEach(key => {
        if (!lastStepsMap.has(key)) {
          lastStepsMap.set(key, { step: null });
        }
      });

      setLastSteps(lastStepsMap);
    } catch (error: any) {
      console.error('Error fetching last steps:', error);
    } finally {
      setLoadingLastSteps(false);
    }
  };

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const baseParams: any = {};

      if (selectedStep !== 'all' && selectedStep) {
        baseParams.step = selectedStep;
      }

      if (selectedFlowType !== 'all' && selectedFlowType) {
        baseParams.flow_type = selectedFlowType;
      }

      if (searchTerm) {
        baseParams.q = searchTerm;
      }

      if (dateFrom) {
        baseParams.date_from = dateFrom;
      }

      if (dateTo) {
        baseParams.date_to = dateTo;
      }

      // Fetch only the current page instead of all pages
      const response = await flowLogsApi.getLogs({
        ...baseParams,
        page: page,
        limit: API_PAGE_LIMIT,
      });

      setLogs(response.data);
      setTotal(response.total);
      setTotalPages(Math.ceil(response.total / UI_PAGE_SIZE));

      // Extract unique flow types and steps from the logs
      const uniqueFlowTypes = new Set<string>();
      const uniqueSteps = new Set<string>();
      response.data.forEach((log: FlowLog) => {
        if (log.flow_type) {
          uniqueFlowTypes.add(log.flow_type);
        }
        if (log.step) {
          uniqueSteps.add(log.step);
        }
      });
      setAvailableFlowTypes(Array.from(uniqueFlowTypes).sort());
      setAvailableSteps(Array.from(uniqueSteps).sort());

      // Fetch last steps for the current page of logs
      await fetchLastStepsForCustomers(response.data);

    } catch (error: any) {
      console.error('Error fetching logs:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to fetch logs. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchLeadStatistics = async () => {
    try {
      setLoadingStatistics(true);
      const params: { date_from?: string; date_to?: string } = {};
      if (dateFrom) params.date_from = dateFrom;
      if (dateTo) params.date_to = dateTo;
      
      const [stats, counts] = await Promise.all([
        flowLogsApi.getLeadStatistics(params),
        flowLogsApi.getLeadCounts(params)
      ]);
      setLeadStatistics(stats);
      setLeadCounts(counts);
    } catch (error: any) {
      console.error('Error fetching lead statistics:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to fetch lead statistics.",
        variant: "destructive"
      });
    } finally {
      setLoadingStatistics(false);
    }
  };

  const aggregatedFlows = useMemo<AggregatedFlow[]>(() => {
    const groups = new Map<string, FlowLog[]>();
    logs.forEach((log) => {
      const key = getGroupKey(log);
      const existing = groups.get(key) || [];
      existing.push(log);
      groups.set(key, existing);
    });

    return Array.from(groups.entries()).map(([key, groupLogs]) => {
      const { outcome, label } = determineOutcome(groupLogs);
      const summaryLog = [...groupLogs].sort((a, b) => {
        const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
        const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
        return bTime - aTime;
      })[0];

      return {
        key,
        flowType: summaryLog.flow_type || 'Unknown',
        logs: groupLogs,
        summaryLog,
        outcome,
        outcomeLabel: label,
      };
    });
  }, [logs]);

  const aggregatedLookup = useMemo(() => {
    const map = new Map<string, AggregatedFlow>();
    aggregatedFlows.forEach((entry) => {
      map.set(entry.key, entry);
    });
    return map;
  }, [aggregatedFlows]);

  const outcomeLookup = useMemo(() => {
    const map = new Map<string, { outcome: FlowOutcome; label: string }>();
    aggregatedFlows.forEach((entry) => {
      map.set(entry.key, { outcome: entry.outcome, label: entry.outcomeLabel });
    });
    return map;
  }, [aggregatedFlows]);

  const displayNameLookup = useMemo(() => {
    const map = new Map<string, string>();
    aggregatedFlows.forEach((entry) => {
      const namedLog = entry.logs.find((log) => (log.name || '').trim().length > 0);
      const fallback = (entry.summaryLog.name || '').trim();
      const value = (namedLog?.name || fallback || '').trim();
      if (value) {
        map.set(entry.key, value);
      }
    });
    return map;
  }, [aggregatedFlows]);

  const searchLower = searchTerm.trim().toLowerCase();
  const selectedStepLower = selectedStep.toLowerCase();

  const filteredLogs = logs.filter((log) => {
    if (selectedFlowType !== 'all' && (log.flow_type || 'Unknown') !== selectedFlowType) {
      return false;
    }
    if (selectedStep !== 'all' && (log.step || '').toLowerCase() !== selectedStepLower) {
      return false;
    }
    if (searchLower) {
      const nameMatch = (log.name || '').toLowerCase().includes(searchLower);
      const phoneMatch = (log.wa_id || '').toLowerCase().includes(searchLower);
      const descMatch = (log.description || '').toLowerCase().includes(searchLower);
      if (!nameMatch && !phoneMatch && !descMatch) {
        return false;
      }
    }
    const groupKey = getGroupKey(log);
    const outcomeData = outcomeLookup.get(groupKey);
    if (selectedOutcome !== 'all' && outcomeData?.outcome !== selectedOutcome) {
      return false;
    }
    return true;
  });

  // Group logs by flow (wa_id + flow_type) to show all steps together
  const groupedLogs = useMemo(() => {
    const groups = new Map<string, FlowLog[]>();
    filteredLogs.forEach((log) => {
      const key = getGroupKey(log);
      const existing = groups.get(key) || [];
      existing.push(log);
      groups.set(key, existing);
    });
    
    const entries = Array.from(groups.entries()).map(([key, logs]) => {
        const sorted = [...logs].sort((a, b) => {
          const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
          const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
          return aTime - bTime; // Oldest first
        });
        return { key, logs: sorted };
    });

    const latestGroupKeyByCustomer = new Map<string, { key: string; timestamp: number }>();
    entries.forEach(({ key, logs }) => {
      const lastLog = logs[logs.length - 1];
      if (!lastLog) return;
      const waId = lastLog.wa_id || lastLog.id;
      if (!waId) return;
      const timestamp = lastLog.created_at ? new Date(lastLog.created_at).getTime() : 0;
      const existing = latestGroupKeyByCustomer.get(waId);
      if (!existing || timestamp > existing.timestamp) {
        latestGroupKeyByCustomer.set(waId, { key, timestamp });
      }
    });

    // For message logs, show all of them. For flow logs, show all but only the latest per customer.
    return entries
      .filter(({ key, logs }) => {
        const firstLog = logs[0];
        if (!firstLog) return false;
        
        // Message logs (Chat flow_type) should always be shown - they don't need flow step validation
        const isMessageLog = firstLog.flow_type === 'Chat' || firstLog.log_type === 'message';
        
        // For message logs, always show them (show all message logs, not filtered by last step)
        if (isMessageLog) {
          return true;
        }
        
        // For flow logs, only show the latest flow per customer (to avoid duplicates)
        const waId = firstLog.wa_id || firstLog.id;
        if (waId) {
          const latestForCustomer = latestGroupKeyByCustomer.get(waId);
          if (latestForCustomer && latestForCustomer.key !== key) {
            return false; // Not the latest flow for this customer
          }
        }
        
        // For flow logs, show them even if last step data hasn't loaded yet
        // We'll show all flow logs, not just those with valid steps
        return true;
      });
  }, [filteredLogs, lastSteps, loadingLastSteps]);

  const filteredTotal = groupedLogs.length;
  const clampedPage = Math.min(Math.max(page, 1), totalPages);
  const paginatedGroups = groupedLogs.slice((clampedPage - 1) * UI_PAGE_SIZE, clampedPage * UI_PAGE_SIZE);
  
  // Expanded step view removed per UI simplification

  const visibleAggregatedFlows = useMemo(() => {
    return aggregatedFlows.filter((entry) => {
      if (selectedFlowType !== 'all' && entry.flowType !== selectedFlowType) {
        return false;
      }
      if (selectedOutcome !== 'all' && entry.outcome !== selectedOutcome) {
        return false;
      }
      if (selectedStep !== 'all') {
        const matchesStep = entry.logs.some((log) => (log.step || '').toLowerCase() === selectedStepLower);
        if (!matchesStep) {
          return false;
        }
      }
      if (searchLower) {
        const matchesSearch = entry.logs.some((log) => {
          const nameMatch = (log.name || '').toLowerCase().includes(searchLower);
          const phoneMatch = (log.wa_id || '').toLowerCase().includes(searchLower);
          const descMatch = (log.description || '').toLowerCase().includes(searchLower);
          return nameMatch || phoneMatch || descMatch;
        });
        if (!matchesSearch) {
          return false;
        }
      }
      return true;
    });
  }, [aggregatedFlows, selectedFlowType, selectedOutcome, selectedStep, selectedStepLower, searchLower]);

  // Calculate summaries from ALL logs (not filtered) for accurate statistics
  const summaries = useMemo(() => {
    if (aggregatedFlows.length === 0) {
      return [] as Array<{
        flowType: string;
        total: number;
        completed: number;
        duplicate: number;
        error: number;
        followup: number;
      }>;
    }

    const summaryMap = new Map<string, {
      total: number;
      completed: number;
      duplicate: number;
      error: number;
      followup: number;
    }>();

    // Use ALL aggregated flows (not filtered) for accurate statistics
    aggregatedFlows.forEach((entry) => {
      const summary = summaryMap.get(entry.flowType) || {
        total: 0,
        completed: 0,
        duplicate: 0,
        error: 0,
        followup: 0,
      };
      summary.total += 1;
      summary[entry.outcome] += 1;
      summaryMap.set(entry.flowType, summary);
    });

    const perFlowSummaries = Array.from(summaryMap.entries()).map(([flowType, data]) => ({
      flowType,
      ...data,
    }));

    const overall = aggregatedFlows.reduce(
      (acc, entry) => {
        acc.total += 1;
        acc[entry.outcome] += 1;
        return acc;
      },
      {
        flowType: 'All Flows',
        total: 0,
        completed: 0,
        duplicate: 0,
        error: 0,
        followup: 0,
      }
    );

    return [overall, ...perFlowSummaries];
  }, [aggregatedFlows]);

  useEffect(() => {
    fetchLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedStep, selectedFlowType, activeTab, dateFrom, dateTo]);

  useEffect(() => {
    setPage(1);
  }, [dateFrom, dateTo]);

  useEffect(() => {
    fetchLeadStatistics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateFrom, dateTo]);

  useEffect(() => {
    setPage((prev) => {
      const next = Math.min(Math.max(prev, 1), totalPages);
      return next === prev ? prev : next;
    });
  }, [totalPages]);

  const handleSearch = () => {
    setPage(1);
    fetchLogs();
  };

  const handleRefresh = () => {
    setPage(1);
    setSearchTerm('');
    setSelectedStep('all');
    setSelectedFlowType('all');
    setActiveTab('all');
    setDateFrom('');
    setDateTo('');
  };

  const handleExportLeads = async () => {
    try {
      setExporting(true);
      const params: { flow_type?: string; date_from?: string; date_to?: string } = {};
      if (selectedFlowType !== 'all') {
        params.flow_type = selectedFlowType;
      }
      if (dateFrom) {
        params.date_from = dateFrom;
      }
      if (dateTo) {
        params.date_to = dateTo;
      }
      const blob = await flowLogsApi.exportPushedLeads(params);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      const timestamp = new Date().toISOString().replace(/[:.-]/g, '').slice(0, 15);
      const parts: string[] = [];
      if (params.flow_type) parts.push(params.flow_type);
      if (params.date_from) parts.push(`from-${params.date_from}`);
      if (params.date_to) parts.push(`to-${params.date_to}`);
      const suffix = parts.length ? `-${parts.join('-')}` : '';
      link.href = url;
      link.setAttribute('download', `pushed-leads${suffix}-${timestamp}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast({
        title: "Export ready",
        description: "Excel sheet with pushed leads downloaded successfully.",
      });
    } catch (error: any) {
      console.error('Failed to export leads:', error);
      toast({
        title: "Export failed",
        description: error?.message || "Unable to export pushed leads right now.",
        variant: "destructive",
      });
    } finally {
      setExporting(false);
    }
  };

  const handleExportNonPushedLeads = async () => {
    try {
      setExporting(true);
      const params: { flow_type?: string; date_from?: string; date_to?: string } = {};
      if (selectedFlowType !== 'all') {
        params.flow_type = selectedFlowType;
      }
      if (dateFrom) {
        params.date_from = dateFrom;
      }
      if (dateTo) {
        params.date_to = dateTo;
      }
      const blob = await flowLogsApi.exportNonPushedLeads(params);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      const timestamp = new Date().toISOString().replace(/[:.-]/g, '').slice(0, 15);
      const parts: string[] = [];
      if (params.flow_type) parts.push(params.flow_type);
      if (params.date_from) parts.push(`from-${params.date_from}`);
      if (params.date_to) parts.push(`to-${params.date_to}`);
      const suffix = parts.length ? `-${parts.join('-')}` : '';
      link.href = url;
      link.setAttribute('download', `non-pushed-leads${suffix}-${timestamp}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast({
        title: "Export ready",
        description: "Excel sheet with non-pushed leads downloaded successfully.",
      });
    } catch (error: any) {
      console.error('Failed to export non-pushed leads:', error);
      toast({
        title: "Export failed",
        description: error?.message || "Unable to export non-pushed leads right now.",
        variant: "destructive",
      });
    } finally {
      setExporting(false);
    }
  };

  const handleExportChatsWithoutPush = async () => {
    try {
      setExporting(true);
      const params: { date_from?: string; date_to?: string } = {};
      if (dateFrom) {
        params.date_from = dateFrom;
      }
      if (dateTo) {
        params.date_to = dateTo;
      }
      const blob = await flowLogsApi.exportChatsWithoutPush(params);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      const timestamp = new Date().toISOString().replace(/[:.-]/g, '').slice(0, 15);
      const parts: string[] = [];
      if (params.date_from) parts.push(`from-${params.date_from}`);
      if (params.date_to) parts.push(`to-${params.date_to}`);
      const suffix = parts.length ? `-${parts.join('-')}` : '';
      link.href = url;
      link.setAttribute('download', `chats-without-push${suffix}-${timestamp}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast({
        title: "Export ready",
        description: "Excel sheet with chats without push downloaded successfully.",
      });
    } catch (error: any) {
      console.error('Failed to export chats without push:', error);
      toast({
        title: "Export failed",
        description: error?.message || "Unable to export chats without push right now.",
        variant: "destructive",
      });
    } finally {
      setExporting(false);
    }
  };

  const handleExportAllLeads = async () => {
    try {
      setExporting(true);
      const params: { flow_type?: string; date_from?: string; date_to?: string } = {};
      if (selectedFlowType !== 'all') {
        params.flow_type = selectedFlowType;
      }
      if (dateFrom) {
        params.date_from = dateFrom;
      }
      if (dateTo) {
        params.date_to = dateTo;
      }
      const blob = await flowLogsApi.exportAllLeads(params);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      const timestamp = new Date().toISOString().replace(/[:.-]/g, '').slice(0, 15);
      const parts: string[] = [];
      if (params.flow_type) parts.push(params.flow_type);
      if (params.date_from) parts.push(`from-${params.date_from}`);
      if (params.date_to) parts.push(`to-${params.date_to}`);
      const suffix = parts.length ? `-${parts.join('-')}` : '';
      link.href = url;
      link.setAttribute('download', `all-leads${suffix}-${timestamp}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast({
        title: "Export ready",
        description: "Excel sheet with all leads (pushed and non-pushed) downloaded successfully.",
      });
    } catch (error: any) {
      console.error('Failed to export all leads:', error);
      toast({
        title: "Export failed",
        description: error?.message || "Unable to export all leads right now.",
        variant: "destructive",
      });
    } finally {
      setExporting(false);
    }
  };

  // Handle tab change
  const handleTabChange = (value: string) => {
    setActiveTab(value);
    setPage(1);
    if (value === 'all') {
      setSelectedFlowType('all');
    } else {
      setSelectedFlowType(value);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    try {
      // Handle ISO format timestamps (may or may not have timezone)
      const hasTZ = /[zZ]|[+\-]\d{2}:?\d{2}$/.test(dateString);
      const normalized = hasTZ ? dateString : `${dateString}Z`;
      const date = new Date(normalized);
      
      // Use IST timezone (Asia/Kolkata)
      const timeZone = 'Asia/Kolkata';
      
      // Format date and time in IST
      return new Intl.DateTimeFormat('en-IN', {
        timeZone,
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }).format(date);
    } catch (error) {
      console.error('Error formatting date:', error, dateString);
      return dateString;
    }
  };

  const getStatusBadge = (statusCode: number | null) => {
    if (statusCode === null || statusCode === undefined) {
      return null;
    }
    if (statusCode >= 200 && statusCode < 300) {
      return (
        <Badge 
          className="bg-green-100 text-green-800 pointer-events-none cursor-default select-none hover:bg-green-100 focus:bg-green-100 active:bg-green-100 border-0"
        >
          Success
        </Badge>
      );
    } else if (statusCode >= 400 && statusCode < 500) {
      return (
        <Badge 
          className="bg-yellow-100 text-yellow-800 pointer-events-none cursor-default select-none hover:bg-yellow-100 focus:bg-yellow-100 active:bg-yellow-100 border-0"
        >
          Client Error
        </Badge>
      );
    } else if (statusCode >= 500) {
      return (
        <Badge 
          className="bg-red-100 text-red-800 pointer-events-none cursor-default select-none hover:bg-red-100 focus:bg-red-100 active:bg-red-100 border-0"
        >
          Server Error
        </Badge>
      );
    }
    return (
      <Badge 
        variant="outline" 
        className="bg-gray-50 text-gray-600 border-gray-200 pointer-events-none cursor-default select-none hover:bg-gray-50 focus:bg-gray-50 active:bg-gray-50"
      >
        {statusCode}
      </Badge>
    );
  };


  return (
    <AppLayout>
      <div className="flex-1 flex flex-col h-screen bg-[#f8fafc] overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          <div className="p-3 sm:p-4 md:p-6 space-y-4 sm:space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <h1 className="text-xl sm:text-2xl font-bold text-[#00b2b8] flex items-center gap-2">
                  Customer Logs
                  <span className="bg-[#e6fafd] text-[#00b2b8] text-xs px-2 py-1 rounded-full">
                    {filteredTotal}
                  </span>
                </h1>
                <p className="text-sm sm:text-base text-gray-600">View customer interaction logs by prompt/step</p>
              </div>
            <div className="flex flex-col gap-2 w-full sm:w-auto sm:flex-row sm:items-center sm:flex-wrap">
              <Button
                onClick={handleRefresh}
                variant="outline"
                className="inline-flex w-full items-center justify-center gap-2 sm:w-auto"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </Button>
              <Button
                onClick={handleExportLeads}
                disabled={exporting}
                className="inline-flex w-full items-center justify-center gap-2 bg-[#00b2b8] text-white hover:bg-[#00949a] sm:w-auto"
              >
                {exporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                {exporting ? 'Preparing...' : 'Export Pushed Leads'}
              </Button>
              <Button
                onClick={handleExportNonPushedLeads}
                disabled={exporting}
                className="inline-flex w-full items-center justify-center gap-2 bg-[#f59e0b] text-white hover:bg-[#d97706] sm:w-auto"
              >
                {exporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                {exporting ? 'Preparing...' : 'Export Non-Pushed Leads'}
              </Button>
              <Button
                onClick={handleExportChatsWithoutPush}
                disabled={exporting}
                className="inline-flex w-full items-center justify-center gap-2 bg-[#8b5cf6] text-white hover:bg-[#7c3aed] sm:w-auto"
              >
                {exporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                {exporting ? 'Preparing...' : 'Export Chats Without Push'}
              </Button>
              <Button
                onClick={handleExportAllLeads}
                disabled={exporting}
                className="inline-flex w-full items-center justify-center gap-2 bg-[#10b981] text-white hover:bg-[#059669] sm:w-auto"
              >
                {exporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                {exporting ? 'Preparing...' : 'Export All Leads'}
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {summaries.length === 0 ? (
              <div className="bg-white border rounded-2xl p-6 text-center text-gray-500 col-span-1 md:col-span-2 lg:col-span-3">
                No flow stats available yet.
              </div>
            ) : (
              summaries.map((summary) => {
                const isOverall = summary.flowType === 'All Flows';
                const isMarketing = summary.flowType === 'treatment';
                const isMetaAd = summary.flowType === 'lead_appointment';
                const title = isOverall ? 'All Flows' : getFlowTypeLabel(summary.flowType);
                const completed = summary.completed;
                const total = summary.total;
                const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

                // Get lead counts for each flow type
                const getLeadCountsForFlow = () => {
                  if (isOverall && leadCounts) {
                    return leadCounts.overall;
                  } else if (isMarketing && leadCounts) {
                    return leadCounts.treatment;
                  } else if (isMetaAd && leadCounts) {
                    return leadCounts.lead_appointment;
                  }
                  return null;
                };

                const flowLeadCounts = getLeadCountsForFlow();
                const leadsGenerated = isOverall && leadStatistics 
                  ? leadStatistics.leads_generated 
                  : completed;
                const totalPushed = flowLeadCounts?.total_leads || 0;

                const handleCardClick = (outcome?: FlowOutcome) => {
                  if (!isOverall) {
                    if (summary.flowType === 'treatment' || summary.flowType === 'lead_appointment') {
                      setSelectedFlowType(summary.flowType);
                      setActiveTab(summary.flowType);
                    } else {
                      setSelectedFlowType(summary.flowType);
                      setActiveTab('all');
                    }
                  } else {
                    setSelectedFlowType('all');
                    setActiveTab('all');
                  }
                  setPage(1);
                  if (outcome) {
                    setSelectedOutcome(outcome);
                  }
                };

                // Styling helpers for professional, light cards
                const getCardStyles = () => {
                  if (isOverall) {
                    return {
                      cardClass: 'bg-white text-gray-900 border border-[#00b2b8]/20 shadow-sm',
                      accentBarClass: 'bg-gradient-to-r from-[#00b2b8] to-[#00949a]',
                      accentTextClass: 'text-[#00b2b8]',
                      subTextClass: 'text-gray-600',
                      pillClass: 'bg-[#e6fafd] text-[#00b2b8] border border-[#00b2b8]/30',
                      buttonDefaultClass: 'border border-gray-100 bg-gray-50 text-gray-600',
                      buttonSelectedClass: 'border-[#00b2b8] bg-[#e6fafd] text-[#00b2b8]',
                    };
                  }
                  if (isMarketing) {
                    return {
                      cardClass: 'bg-white text-gray-900 border border-[#00a8ae]/20 shadow-sm',
                      accentBarClass: 'bg-gradient-to-r from-[#00a8ae] to-[#34d0d9]',
                      accentTextClass: 'text-[#00949a]',
                      subTextClass: 'text-gray-600',
                      pillClass: 'bg-[#e5f9fb] text-[#00949a] border border-[#00a8ae]/30',
                      buttonDefaultClass: 'border border-gray-100 bg-gray-50 text-gray-600',
                      buttonSelectedClass: 'border-[#00949a] bg-[#e5f9fb] text-[#00949a]',
                    };
                  }
                  if (isMetaAd) {
                    return {
                      cardClass: 'bg-white text-gray-900 border border-[#009ea6]/20 shadow-sm',
                      accentBarClass: 'bg-gradient-to-r from-[#00b2b8] to-[#5ed3df]',
                      accentTextClass: 'text-[#008c99]',
                      subTextClass: 'text-gray-600',
                      pillClass: 'bg-[#e8fbfb] text-[#008c99] border border-[#00a0a5]/30',
                      buttonDefaultClass: 'border border-gray-100 bg-gray-50 text-gray-600',
                      buttonSelectedClass: 'border-[#008c99] bg-[#e8fbfb] text-[#008c99]',
                    };
                  }
                  return {
                    cardClass: 'bg-white text-gray-900 border border-gray-100 shadow-sm',
                    accentBarClass: 'bg-gray-200',
                    accentTextClass: 'text-gray-900',
                    subTextClass: 'text-gray-600',
                    pillClass: 'bg-gray-50 text-gray-700 border border-gray-200',
                    buttonDefaultClass: 'border border-gray-100 bg-gray-50 text-gray-600',
                    buttonSelectedClass: 'border-[#00b2b8] bg-[#e6fafd] text-[#00b2b8]',
                  };
                };

                const {
                  cardClass,
                  accentBarClass,
                  accentTextClass,
                  subTextClass,
                  pillClass,
                  buttonDefaultClass,
                  buttonSelectedClass,
                } = getCardStyles();

                return (
                  <Card
                    key={summary.flowType}
                    className={`rounded-2xl hover:shadow-lg transition ${cardClass}`}
                  >
                    <CardHeader className="pb-3">
                      <div className={`h-1.5 rounded-full mb-4 ${accentBarClass}`} />
                      <CardTitle className="text-lg font-semibold">{title}</CardTitle>
                      <p className={`text-sm ${subTextClass}`}>
                        {summary.total} unique customers
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className={`text-3xl lg:text-4xl font-bold ${accentTextClass}`}>
                            {leadsGenerated}
                          </div>
                          <p className={`${subTextClass} text-sm mt-1`}>
                            Leads generated {isOverall && leadStatistics ? '(Pushed to Zoho)' : ''}
                          </p>
                          {totalPushed > 0 && (
                            <p className={`${subTextClass} text-xs mt-1`}>
                              Total pushed: {totalPushed}
                            </p>
                          )}
                        </div>
                        <Badge variant="outline" className={`flex-shrink-0 ${pillClass}`}>
                          {percentage}%
                        </Badge>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        {(['duplicate', 'error', 'followup'] as FlowOutcome[]).map((outcome) => {
                          const value = isOverall && leadStatistics 
                            ? (outcome === 'duplicate' ? leadStatistics.duplicates 
                               : outcome === 'error' ? leadStatistics.errors 
                               : leadStatistics.followups)
                            : summary[outcome];
                          return (
                            <button
                              key={outcome}
                              onClick={() => handleCardClick(outcome)}
                              className={`text-left rounded-md px-3 py-2 text-xs font-medium transition duration-200 hover:shadow ${
                                selectedOutcome === outcome && !isOverall
                                  ? buttonSelectedClass
                                  : buttonDefaultClass
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span>{OUTCOME_LABELS[outcome]}</span>
                                <span className="font-semibold">{value}</span>
                              </div>
                            </button>
                          );
                        })}
                        <button
                          onClick={() => handleCardClick('completed')}
                          className={`col-span-2 text-left rounded-md px-3 py-2 text-xs font-semibold transition duration-200 hover:shadow ${
                            selectedOutcome === 'completed' && !isOverall
                              ? buttonSelectedClass
                              : buttonDefaultClass
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span>{OUTCOME_LABELS.completed}</span>
                            <span className="font-semibold">{isOverall && leadStatistics ? leadStatistics.completed : summary.completed}</span>
                          </div>
                        </button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>

          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Filter className="w-5 h-5" />
                Filters
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                <div className="space-y-2">
                  <Label htmlFor="flow-type">Flow Type</Label>
                  <Select value={selectedFlowType} onValueChange={setSelectedFlowType}>
                    <SelectTrigger id="flow-type">
                      <SelectValue placeholder="All Flow Types" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Flow Types</SelectItem>
                      {availableFlowTypes.map((type) => (
                        <SelectItem key={type} value={type}>
                          {getFlowTypeLabel(type)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="step">Stopped At (Step)</Label>
                  <Select value={selectedStep} onValueChange={setSelectedStep}>
                    <SelectTrigger id="step">
                      <SelectValue placeholder="All Steps" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Steps</SelectItem>
                      {availableSteps.map((step) => (
                        <SelectItem key={step} value={step}>
                          {getStepLabel(step)} {step !== getStepLabel(step) ? `(${step})` : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="outcome">Outcome</Label>
                  <Select
                    value={selectedOutcome}
                    onValueChange={(val) => {
                      setSelectedOutcome(val as 'all' | FlowOutcome);
                      setPage(1);
                    }}
                  >
                    <SelectTrigger id="outcome">
                      <SelectValue placeholder="All outcomes" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Outcomes</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="duplicate">Duplicates</SelectItem>
                      <SelectItem value="error">Errors</SelectItem>
                      <SelectItem value="followup">Follow-ups</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="search">Search</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                    <Input
                      id="search"
                      placeholder="Search by name, phone..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                      className="pl-10"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="date-from">Start Date</Label>
                  <Input
                    id="date-from"
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="date-to">End Date</Label>
                  <Input
                    id="date-to"
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                  />
                </div>

                <div className="space-y-2 sm:col-span-2 lg:col-span-1">
                  <Label className="invisible">Search</Label>
                  <Button
                    onClick={handleSearch}
                    className="w-full bg-[#00b2b8] text-white hover:bg-[#00949a]"
                  >
                    <Search className="w-4 h-4 mr-2" />
                    Search
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Table */}
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="flex items-center gap-2">
                <Loader2 className="w-6 h-6 animate-spin" />
                <span className="text-gray-600">Loading logs...</span>
              </div>
            </div>
          ) : (
            <>
              <div className="overflow-hidden rounded-xl border bg-white shadow-sm w-full">
                <div className="w-full overflow-x-hidden">
                  <Table className="min-w-full">
                    <TableHeader>
                      <TableRow>
                        <TableHead className="font-semibold min-w-[150px]">Customer Name</TableHead>
                        <TableHead className="font-semibold min-w-[120px]">Phone (WA ID)</TableHead>
                        <TableHead className="font-semibold min-w-[100px]">Status Code</TableHead>
                        <TableHead className="font-semibold min-w-[100px]">Status</TableHead>
                        <TableHead className="font-semibold min-w-[120px]">Flow Type</TableHead>
                        <TableHead className="font-semibold min-w-[120px]">Stopped At</TableHead>
                        <TableHead className="font-semibold min-w-[120px]">Last Step</TableHead>
                        <TableHead className="font-semibold min-w-[200px]">Response/JSON</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredTotal === 0 ? (
                        <TableRow>
                          <TableCell colSpan={10} className="text-center py-8">
                            <p className="text-gray-500">
                              {searchTerm || selectedStep !== 'all' || selectedFlowType !== 'all'
                                ? 'No logs found matching your filters.'
                                : 'No logs found.'}
                            </p>
                          </TableCell>
                        </TableRow>
                      ) : (
                        paginatedGroups.map((group) => {
                          const firstLog = group.logs[0];
                          const lastLog = group.logs[group.logs.length - 1];
                          const groupKey = group.key;
                          const aggregatedEntry = aggregatedLookup.get(groupKey);
                          const logsForStatus = aggregatedEntry?.logs || group.logs;
                          const latestStatusLog = [...logsForStatus].slice().reverse().find((log) => log.status_code !== null && log.status_code !== undefined);
                          const statusLog = latestStatusLog || logsForStatus[logsForStatus.length - 1];
                          const statusCode = statusLog?.status_code ?? null;
                          const outcomeData = outcomeLookup.get(groupKey);
                          const baseDisplayName = displayNameLookup.get(groupKey) || firstLog.name || 'Unknown';
                          
                          // Get last step from API data (same flow_type)
                          const isMessageLog = firstLog.flow_type === 'Chat' || firstLog.log_type === 'message';
                          const customerKey = `${firstLog.wa_id || ''}__${firstLog.flow_type || 'Unknown'}`;
                          const lastStepData = lastSteps.get(customerKey);
                          const lastStep = isMessageLog ? lastLog.step || 'Message' : (lastStepData?.step || lastLog.step || null);
                          const isEntryOrWelcomeStep = !isMessageLog && ((lastStepData?.step || '').toLowerCase().includes('entry') || (lastStepData?.step || '').toLowerCase().includes('welcome'));
                          const whatsappName = (lastStepData?.fullResponse?.customer_name || '').trim();
                          const displayName =
                            whatsappName
                              ? whatsappName
                              : (!baseDisplayName || baseDisplayName === 'Unknown') && isEntryOrWelcomeStep
                              ? 'Unknown'
                              : baseDisplayName || 'Unknown';
                          return (
                            <React.Fragment key={groupKey}>
                              <TableRow className="hover:bg-gray-50">
                                <TableCell className="font-medium min-w-[150px]">
                                  <div className="flex items-center gap-2">
                                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                                      <span className="text-xs font-semibold text-blue-700">
                                        {(displayName || 'U').charAt(0).toUpperCase()}
                                      </span>
                                    </div>
                                    <span className="truncate">{displayName}</span>
                                  </div>
                                </TableCell>
                                <TableCell className="text-sm text-gray-600 font-mono min-w-[120px]">
                                  <span className="truncate block">{firstLog.wa_id || 'N/A'}</span>
                                </TableCell>
                                <TableCell>
                                  {statusCode !== null && statusCode !== undefined ? (
                                      <Badge 
                                        className={
                                        statusCode >= 200 && statusCode < 300
                                            ? 'bg-green-100 text-green-800 w-fit pointer-events-none cursor-default select-none hover:bg-green-100 focus:bg-green-100 active:bg-green-100 border-0'
                                          : statusCode >= 400 && statusCode < 500
                                            ? 'bg-yellow-100 text-yellow-800 w-fit pointer-events-none cursor-default select-none hover:bg-yellow-100 focus:bg-yellow-100 active:bg-yellow-100 border-0'
                                            : 'bg-red-100 text-red-800 w-fit pointer-events-none cursor-default select-none hover:bg-red-100 focus:bg-red-100 active:bg-red-100 border-0'
                                        }
                                      >
                                      {statusCode}
                                      </Badge>
                                  ) : (
                                    <span className="text-xs text-gray-400">-</span>
                                    )}
                                </TableCell>
                                <TableCell>
                                  {getStatusBadge(statusCode) || <span className="text-xs text-gray-400">-</span>}
                                </TableCell>
                                <TableCell>
                                  <Badge variant="outline">{firstLog.flow_type ? getFlowTypeLabel(firstLog.flow_type) : 'Unknown'}</Badge>
                                </TableCell>
                                <TableCell>
                                  <div className="flex flex-col gap-1">
                                    {lastStep ? (
                                      <Badge 
                                        variant="secondary" 
                                        className="text-xs w-fit pointer-events-none cursor-default select-none hover:bg-secondary focus:bg-secondary active:bg-secondary" 
                                        title={lastStep}
                                      >
                                        {getStepLabel(lastStep)}
                                      </Badge>
                                    ) : (
                                      <span className="text-xs text-gray-400">-</span>
                                    )}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  {(() => {
                                    const customerKey = `${firstLog.wa_id || ''}__${firstLog.flow_type || 'Unknown'}`;
                                    const lastStepData = lastSteps.get(customerKey);
                                    
                                    if (loadingLastSteps) {
                                      return <Loader2 className="w-4 h-4 animate-spin text-gray-400" />;
                                    }
                                    
                                    if (lastStepData?.step) {
                                      return (
                                        <div className="flex flex-col gap-1">
                                          <Badge 
                                            variant="outline" 
                                            className="text-xs w-fit border-blue-200 text-blue-700 bg-blue-50 pointer-events-none cursor-default select-none hover:bg-blue-50 focus:bg-blue-50 active:bg-blue-50"
                                          >
                                            {getStepLabel(lastStepData.step)}
                                          </Badge>
                                          {lastStepData.reached_at && (
                                            <span className="text-xs text-gray-500">
                                              {formatDate(lastStepData.reached_at || null)}
                                            </span>
                                          )}
                                        </div>
                                      );
                                    }
                                    
                                    return <span className="text-xs text-gray-400">-</span>;
                                  })()}
                                </TableCell>
                                <TableCell className="max-w-xs lg:max-w-md">
                                  {(() => {
                                    // First check if we have last step API response
                                    const customerKey = `${firstLog.wa_id || ''}__${firstLog.flow_type || 'Unknown'}`;
                                    const lastStepData = lastSteps.get(customerKey);
                                    
                                    if (lastStepData?.fullResponse) {
                                      // Show the last step API response in JSON format
                                      const jsonString = JSON.stringify(lastStepData.fullResponse, null, 2);
                                      return (
                                        <JsonResponseCell 
                                          log={lastLog} 
                                          displayName={displayName} 
                                          jsonData={{ isJson: true, parsed: lastStepData.fullResponse, raw: jsonString }} 
                                          hasError={false} 
                                        />
                                      );
                                    }
                                    
                                    // Fallback to showing response_json from log if available
                                    if (lastLog.response_json) {
                                      return (
                                        <JsonResponseCell 
                                          log={lastLog} 
                                          displayName={displayName} 
                                          jsonData={parseJsonStringValue(lastLog.response_json)} 
                                          hasError={Boolean(lastLog.status_code && lastLog.status_code >= 400)} 
                                        />
                                      );
                                    }
                                    
                                    return <span className="text-xs text-gray-400">No response payload</span>;
                                  })()}
                                </TableCell>
                              </TableRow>
                            </React.Fragment>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex flex-col gap-3 py-4 text-sm text-gray-600 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    Showing {filteredTotal === 0 ? 0 : ((clampedPage - 1) * UI_PAGE_SIZE) + 1} to {Math.min(clampedPage * UI_PAGE_SIZE, filteredTotal)} of {filteredTotal} logs
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={clampedPage === 1}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={clampedPage === totalPages}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

