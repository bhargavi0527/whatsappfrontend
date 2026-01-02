import { useRef, useState, useEffect } from "react";
import axios from "axios";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Paperclip, Smile, Send, Mic, Image, FileText, FileSpreadsheet, MapPin, LocateFixed, LayoutTemplate, MessageSquareQuote, Trash2, Loader2, Square, X } from "lucide-react";
import {api, quickReplyApi} from "@/lib/api.ts";
import type { QuickReply } from "@/lib/api.ts";
import TemplateDialog from "./TemplateDialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import EmojiPicker, { EmojiClickData } from "emoji-picker-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { toast, Toaster } from "react-hot-toast";
import { string } from "zod";
//comment comment comment
// ✅ Type-safe and modern fix for default marker icons in Leaflet
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
});


interface Props {
    waId: string;
    clientId: string;
    clientName: string;
    onTemplateSent?: (templateName: string) => void;
    onMediaSent?: () => void; // Callback when image/video/document is sent
    peer?: string; // Business number (peer) to send from
}

// Component to handle map clicks and marker placement
const LocationMarker = ({ setLocationMarker }) => {
    useMapEvents({
        click(e) {
            setLocationMarker(e.latlng);
        },
    });
    return null;
};

export default function WhatsAppInput({ waId, clientId, clientName, onTemplateSent, onMediaSent, peer }: Props) {
    const [message, setMessage] = useState("");
    const [file, setFile] = useState<File | null>(null);
    const [fileType, setFileType] = useState<"image" | "document" | "video" | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const [loading,setLoading] = useState(false);
    const [templateDialogOpen, setTemplateDialogOpen] = useState(false);
    const [templates, setTemplates] = useState<any[]>([]);
    const [loadingTemplates, setLoadingTemplates] = useState(false);
    const [selectedTemplate, setSelectedTemplate] = useState<any>(null);
    // Holds the actual values typed by the user (in send order: HEADER first, then BODY)
    const [templateParams, setTemplateParams] = useState<string[]>([]);
    // Metadata for each param so we can label them (component + placeholder number)
    const [paramMeta, setParamMeta] = useState<{ component: 'HEADER' | 'BODY'; number: number }[]>([]);
    const [sendingTemplate, setSendingTemplate] = useState(false);
    // Fallback counts when placeholders are not detectable from metadata
    const [headerCount, setHeaderCount] = useState<number>(0);
    const [bodyCount, setBodyCount] = useState<number>(0);
    // Some templates require a media ID in HEADER (IMAGE/VIDEO/DOCUMENT)
    const [headerRequiresMedia, setHeaderRequiresMedia] = useState<boolean>(false);
    const [headerMediaId, setHeaderMediaId] = useState<string>("");

    // State for Location Sharing
    const [isLocationDialogOpen, setIsLocationDialogOpen] = useState(false);
    const [locationMarker, setLocationMarker] = useState<{ lat: number, lng: number } | null>(null);
    const [quickRepliesOpen, setQuickRepliesOpen] = useState(false);
    const [quickReplies, setQuickReplies] = useState<QuickReply[]>([]);
    const [quickRepliesLoading, setQuickRepliesLoading] = useState(false);
    const [quickReplyForm, setQuickReplyForm] = useState({ title: "", content: "", category: "" });
    const [quickReplySaving, setQuickReplySaving] = useState(false);
    const [deletingQuickReplyId, setDeletingQuickReplyId] = useState<string | null>(null);

    // Audio recording state
    const [isRecording, setIsRecording] = useState(false);
    const [recordingTime, setRecordingTime] = useState(0);
    const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
    const [audioUrl, setAudioUrl] = useState<string | null>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);
    const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);


    const handleEmojiClick = (emojiData: EmojiClickData) => {
        setMessage(prevMessage => prevMessage + emojiData.emoji);
    };

    const handleFileSelect = (type: "image" | "document" | "video") => {
        setFileType(type);
        fileInputRef.current?.click();
    };

    const handleLocationShare = () => {
        setIsLocationDialogOpen(true);
    };

    const handleSendLocation = async () => {
        if (!locationMarker) {
            toast.error("Please select a location on the map.");
            return;
        }

        try {
            setLoading(true);
            const formData = new FormData();
            formData.append('wa_id', waId);
            formData.append('type', 'location');
            formData.append('latitude', locationMarker.lat.toString());
            formData.append('longitude', locationMarker.lng.toString());
            // ✅ Fix: Set a default location name here
            formData.append('location_name', 'Shared Location');
            formData.append('location_address', `Lat: ${locationMarker.lat.toFixed(4)}, Lng: ${locationMarker.lng.toFixed(4)}`);
            if (peer) {
                formData.append('peer', peer);
            }

            const res = await api.post(
                "/secret/send-message",
                formData,
                {
                    headers: {
                        "Content-Type": "multipart/form-data",
                    },
                }
            );

            console.log("Location sent:", res.data);
            toast.success("Location sent successfully!");
            setIsLocationDialogOpen(false);
            setLocationMarker(null);
        } catch (error) {
            console.error("Location send failed", error);
            toast.error("Failed to send location.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!quickRepliesOpen) {
            return;
        }

        let isActive = true;
        setQuickRepliesLoading(true);
        quickReplyApi
            .list()
            .then((res) => {
                if (!isActive) {
                    return;
                }
                setQuickReplies(res?.items ?? []);
            })
            .catch((error) => {
                console.error("Quick replies fetch failed", error);
                if (isActive) {
                    toast.error("Unable to load quick replies");
                }
            })
            .finally(() => {
                if (isActive) {
                    setQuickRepliesLoading(false);
                }
            });

        return () => {
            isActive = false;
        };
    }, [quickRepliesOpen]);
    const handleGetCurrentLocation = () => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    setLocationMarker({
                        lat: position.coords.latitude,
                        lng: position.coords.longitude,
                    });
                    toast.success("Current location retrieved!");
                },
                () => {
                    toast.error("Could not retrieve your location.");
                }
            );
        } else {
            toast.error("Geolocation is not supported by your browser.");
        }
    };


    const handleSendCatalogue = async () => {
        setLoading(true);
        const formData = new FormData();
        formData.append("wa_id", waId);
        formData.append("type", "interactive");
        formData.append("body", "new ");
        if (peer) {
            formData.append("peer", peer);
        }

        try {
            const res = await api.post("/secret/send-message", formData, {
                headers: {
                    "Content-Type": "multipart/form-data",
                },
            });
            console.log("Catalogue sent:", res.data);
        } catch (error) {
            console.error("Catalogue send failed", error);
        } finally {
            setLoading(false);
        }
    };

    const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
        }
    };

    const handleSend = async () => {
        if (!message && !file) return;
        setLoading(true);
        const formData = new FormData();
        formData.append("wa_id", waId);
        formData.append("type", file ? fileType! : "text");
        formData.append("body", message);
        if (file) formData.append("file", file);
        if (peer) formData.append("peer", peer);

        try {
            const res = await api.post("/secret/send-message", formData, {
                headers: {
                    "Content-Type": "multipart/form-data",
                },
            });
            console.log("Sent:", res.data);
            
            // Show success message for media uploads
            if (file && res.data.status === "success") {
                if (fileType === "video") {
                    toast.success("Video sent successfully!");
                } else if (fileType === "image") {
                    toast.success("Image sent successfully!");
                } else if (fileType === "document") {
                    toast.success("Document sent successfully!");
                }
                // Trigger callback to refetch messages
                onMediaSent?.();
            }
            
            setMessage("");
            setFile(null);
            setFileType(null);
        } catch (error) {
            console.error("Send failed", error);
            toast.error("Failed to send message. Please try again.");
        }
        finally {
            setLoading(false);
        }
    };

    const handleApplyQuickReply = (reply: QuickReply) => {
        setMessage((prev) => {
            if (!prev || prev.trim().length === 0) {
                return reply.content;
            }
            return `${prev.trimEnd()}\n\n${reply.content}`;
        });
        toast.success(`Added "${reply.title}" to the message`);
        setQuickRepliesOpen(false);
    };

    const handleCreateQuickReply = async () => {
        const title = quickReplyForm.title.trim();
        const content = quickReplyForm.content.trim();
        const category = quickReplyForm.category.trim();

        if (!title || !content) {
            toast.error("Title and message are required");
            return;
        }

        try {
            setQuickReplySaving(true);
            const created = await quickReplyApi.create({
                title,
                content,
                category: category || undefined,
            });
            setQuickReplies((prev) => [created, ...prev]);
            setQuickReplyForm({ title: "", content: "", category: "" });
            toast.success("Quick reply saved");
        } catch (error: any) {
            console.error("Quick reply creation failed", error);
            toast.error(error?.response?.data?.detail || "Unable to save quick reply");
        } finally {
            setQuickReplySaving(false);
        }
    };

    const handleDeleteQuickReply = async (replyId: string) => {
        try {
            setDeletingQuickReplyId(replyId);
            await quickReplyApi.delete(replyId);
            setQuickReplies((prev) => prev.filter((qr) => qr.id !== replyId));
            toast.success("Quick reply removed");
        } catch (error) {
            console.error("Quick reply delete failed", error);
            toast.error("Unable to delete quick reply");
        } finally {
            setDeletingQuickReplyId(null);
        }
    };

    // Audio recording handlers
    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mediaRecorder = new MediaRecorder(stream, {
                mimeType: 'audio/webm;codecs=opus' // Use webm for better browser support
            });
            
            audioChunksRef.current = [];
            
            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    audioChunksRef.current.push(event.data);
                }
            };
            
            mediaRecorder.onstop = () => {
                const blob = new Blob(audioChunksRef.current, { type: 'audio/webm;codecs=opus' });
                setAudioBlob(blob);
                const url = URL.createObjectURL(blob);
                setAudioUrl(url);
                // Stop all tracks to release microphone
                stream.getTracks().forEach(track => track.stop());
            };
            
            mediaRecorderRef.current = mediaRecorder;
            mediaRecorder.start();
            setIsRecording(true);
            setRecordingTime(0);
            
            // Start timer
            recordingIntervalRef.current = setInterval(() => {
                setRecordingTime((prev) => prev + 1);
            }, 1000);
        } catch (error) {
            console.error("Error starting recording:", error);
            toast.error("Failed to access microphone. Please check permissions.");
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
            if (recordingIntervalRef.current) {
                clearInterval(recordingIntervalRef.current);
                recordingIntervalRef.current = null;
            }
        }
    };

    const cancelRecording = () => {
        stopRecording();
        setAudioBlob(null);
        if (audioUrl) {
            URL.revokeObjectURL(audioUrl);
            setAudioUrl(null);
        }
        setRecordingTime(0);
    };

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const handleSendAudio = async () => {
        if (!audioBlob) return;
        
        try {
            setLoading(true);
            // Convert webm to a format WhatsApp accepts (ogg or mp3)
            // For now, send as webm - backend will handle conversion if needed
            const audioFile = new File([audioBlob], 'audio.webm', { type: 'audio/webm;codecs=opus' });
            
            const formData = new FormData();
            formData.append("wa_id", waId);
            formData.append("type", "audio");
            formData.append("file", audioFile);
            if (peer) {
                formData.append("peer", peer);
            }

            const res = await api.post("/secret/send-message", formData, {
                headers: {
                    "Content-Type": "multipart/form-data",
                },
            });
            
            console.log("Audio sent:", res.data);
            toast.success("Audio sent successfully!");
            
            // Clean up
            cancelRecording();
            onMediaSent?.();
        } catch (error) {
            console.error("Audio send failed", error);
            toast.error("Failed to send audio. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (recordingIntervalRef.current) {
                clearInterval(recordingIntervalRef.current);
            }
            if (audioUrl) {
                URL.revokeObjectURL(audioUrl);
            }
            if (mediaRecorderRef.current && isRecording) {
                mediaRecorderRef.current.stop();
            }
        };
    }, [audioUrl, isRecording]);

    // Fetch templates when dialog opens
    useEffect(() => {
        if (templateDialogOpen) {
            setLoadingTemplates(true);
            api.get('/templates/meta', {
                headers: { 'accept': 'application/json' }
            })
                .then(res => {
                    setTemplates(res.data.data || []);
                })
                .catch(() => setTemplates([]))
                .finally(() => setLoadingTemplates(false));
        }
    }, [templateDialogOpen]);

    // When template changes, extract params from HEADER and BODY and prefill from examples
    useEffect(() => {
        if (!selectedTemplate) {
            setTemplateParams([]);
            setParamMeta([]);
            setHeaderCount(0);
            setBodyCount(0);
            setHeaderRequiresMedia(false);
            setHeaderMediaId("");
            return;
        }

        const extractNumbers = (text?: string): number[] => {
            if (!text) return [];
            const found = text.match(/{{\d+}}/g) || [];
            return [...new Set(found.map((m) => parseInt(m.replace(/[^0-9]/g, ''), 10)))].sort((a, b) => a - b);
        };

        const header = selectedTemplate.components?.find((c: any) => c.type === 'HEADER');
        const body = selectedTemplate.components?.find((c: any) => c.type === 'BODY');

        // Header params (TEXT headers only)
        const headerNums: number[] = header?.format === 'TEXT' ? extractNumbers(header?.text) : [];
        const headerExamples: string[] = Array.isArray(header?.example?.header_text) ? header.example.header_text : [];

        // Body params
        const bodyNums: number[] = extractNumbers(body?.text);
        const bodyExamplesRow: string[] = Array.isArray(body?.example?.body_text)?.[0]
            ? body.example.body_text[0]
            : [];

        // Build metadata: HEADER params first (required by most backends), then BODY params
        const meta: { component: 'HEADER' | 'BODY'; number: number }[] = [
            ...headerNums.map((n) => ({ component: 'HEADER' as const, number: n })),
            ...bodyNums.map((n) => ({ component: 'BODY' as const, number: n })),
        ];

        // Prefill values from examples when available
        const values: string[] = meta.map((m) => {
            if (m.component === 'HEADER') {
                // headerText examples align with number index - 1
                const exampleVal = headerExamples[m.number - 1];
                // Provide a sensible default for the first header param when no example is provided
                if (exampleVal === undefined || exampleVal === null || `${exampleVal}`.trim() === '') {
                    return m.number === 1 ? (clientName || '') : '';
                }
                return exampleVal;
            }
            // BODY: first row of body_text examples
            const bodyVal = bodyExamplesRow[m.number - 1];
            return bodyVal !== undefined && bodyVal !== null ? bodyVal : '';
        });

        setParamMeta(meta);
        setTemplateParams(values);
        // Header media requirement (IMAGE/VIDEO/DOCUMENT)
        const needsMedia = header && header.format && header.format !== 'TEXT' && ['IMAGE','VIDEO','DOCUMENT','IMAGE_URL','VIDEO_URL','DOCUMENT_URL'].includes(String(header.format).toUpperCase());
        setHeaderRequiresMedia(!!needsMedia);
        // Try best-effort prefill from examples if any known keys exist
        if (needsMedia) {
            const possible = header?.example?.header_handle || header?.example?.media_id || header?.example?.header_media_id || '';
            setHeaderMediaId(typeof possible === 'string' ? possible : (Array.isArray(possible) ? possible[0] : ''));
        } else {
            setHeaderMediaId("");
        }
        // Reset manual counts when we can detect placeholders
        if (meta.length > 0) {
            setHeaderCount(meta.filter((m) => m.component === 'HEADER').length);
            setBodyCount(meta.filter((m) => m.component === 'BODY').length);
        } else {
            // No placeholders detected; allow user to specify counts
            setHeaderCount(0);
            setBodyCount(0);
        }
    }, [selectedTemplate]);

    return (
        <div className="w-full p-2 border-t bg-background flex flex-col">
            <div className="flex items-center gap-2 px-2">
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                            <Paperclip className="w-5 h-5" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                        <DropdownMenuItem onClick={() => handleFileSelect("image")}>
                            <Image className="mr-2 h-4 w-4" />
                            Photos
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleFileSelect("video")}>
                            <svg className="mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                            </svg>
                            Video
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleFileSelect("document")}>
                            <FileText className="mr-2 h-4 w-4" />
                            Document
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={handleSendCatalogue}>
                            <FileSpreadsheet className="mr-2 h-4 w-4" />
                            Catalogue
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={handleLocationShare}>
                            <MapPin className="mr-2 h-4 w-4" />
                            Location
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setTemplateDialogOpen(true)}>
                            <LayoutTemplate className="mr-2 h-4 w-4" />
                            Templates
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>

                <Popover>
                    <PopoverTrigger asChild>
                        <Button variant="ghost" size="icon" type="button" aria-label="Add emoji">
                            <Smile className="w-5 h-5" />
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-1" side="top" align="end">
                        <EmojiPicker
                            onEmojiClick={handleEmojiClick}
                            width={300}
                            height={250}
                            searchDisabled={false}
                            previewConfig={{
                                showPreview: false
                            }}
                            skinTonesDisabled={true}
                        />
                    </PopoverContent>
                </Popover>

                <Button
                    variant="ghost"
                    size="icon"
                    type="button"
                    aria-label="Open quick replies"
                    onClick={() => setQuickRepliesOpen(true)}
                >
                    <MessageSquareQuote className="w-5 h-5" />
                </Button>

                <Textarea
                    value={message}
                    disabled={loading}
                    onChange={(e) => setMessage(e.target.value)}
                    className="flex-grow resize-none min-h-[40px] max-h-[80px] rounded-xl"
                    placeholder="Type a message"
                />

                {isRecording ? (
                    <>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={stopRecording}
                            className="text-red-500 hover:text-red-600"
                        >
                            <Square className="w-5 h-5 fill-current" />
                        </Button>
                        <span className="text-sm text-red-500 font-medium min-w-[60px] text-center">
                            {formatTime(recordingTime)}
                        </span>
                    </>
                ) : audioBlob ? (
                    <>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={cancelRecording}
                            className="text-gray-500"
                        >
                            <X className="w-5 h-5" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            disabled={loading}
                            onClick={handleSendAudio}
                            className="text-[#00b2bb]"
                        >
                            <Send className="w-5 h-5" />
                        </Button>
                    </>
                ) : message || file ? (
                    <Button
                        variant="ghost"
                        size="icon"
                        disabled={loading}
                        onClick={handleSend}
                    >
                        <Send className="w-5 h-5" />
                    </Button>
                ) : (
                    <Button
                        variant="ghost"
                        size="icon"
                        disabled={loading}
                        onClick={startRecording}
                        className="hover:text-red-500"
                        title="Record audio message"
                    >
                        <Mic className="w-5 h-5" />
                    </Button>
                )}
            </div>

            {file && (
                <div className="text-xs text-[#00b2bb] px-3 pt-1">
                    Attached: <span className="font-medium">{file.name}</span>
                </div>
            )}

            {audioBlob && audioUrl && (
                <div className="px-3 pt-1 pb-2 flex items-center gap-2">
                    <div className="flex-1">
                        <p className="text-xs text-[#00b2bb] font-medium">Audio recorded ({formatTime(recordingTime)})</p>
                        <audio src={audioUrl} controls className="w-full h-8 mt-1" />
                    </div>
                </div>
            )}

            <input
                key={fileType}
                type="file"
                accept={
                    fileType === "image"
                        ? "image/*"
                        : fileType === "document"
                            ? ".pdf,.doc,.docx,.txt,application/pdf,text/plain"
                            : fileType === "video"
                                ? "video/*"
                                : "*"
                }
                className="hidden"
                ref={fileInputRef}
                onChange={onFileChange}
            />

            {/* Template Dialog */}
            <Dialog open={templateDialogOpen} onOpenChange={setTemplateDialogOpen}>
                <DialogContent className="sm:max-w-[400px]">
                    <DialogHeader>
                        <DialogTitle>Send Template</DialogTitle>
                    </DialogHeader>
                    {loadingTemplates ? (
                        <div className="text-center py-4">Loading templates...</div>
                    ) : (
                        <>
                            <div className="mb-2">
                                <label className="block text-sm font-medium mb-1">Select Template</label>
                                <select
                                    className="w-full border rounded px-2 py-1"
                                    value={selectedTemplate?.name || ""}
                                    onChange={e => {
                                        const t = templates.find(t => t.name === e.target.value);
                                        setSelectedTemplate(t || null);
                                    }}
                                >
                                    <option value="">-- Select --</option>
                                    {templates.length === 0 && (
                                        <option disabled>No templates found</option>
                                    )}
                                    {templates.map(t => (
                                        <option key={t.name} value={t.name}>{t.name}</option>
                                    ))}
                                </select>
                            </div>
                            {selectedTemplate && (
                                <div className="space-y-2">
                                    {headerRequiresMedia && (
                                        <div className="space-y-1">
                                            <label className="block text-xs font-medium">Header media ID (required)</label>
                                            <Input
                                                value={headerMediaId}
                                                onChange={(e) => setHeaderMediaId(e.target.value)}
                                                placeholder="Paste media ID for header (image/video/document)"
                                            />
                                        </div>
                                    )}
                                    {paramMeta.length === 0 && (
                                        <div className="space-y-2">
                                            <p className="text-xs text-gray-600">No placeholders detected. Specify how many parameters are needed.</p>
                                            <div className="grid grid-cols-2 gap-2">
                                                <div>
                                                    <label className="block text-xs mb-1">HEADER params</label>
                                                    <Input
                                                        type="number"
                                                        min={0}
                                                        value={headerCount}
                                                        onChange={(e) => {
                                                            const next = Math.max(0, parseInt(e.target.value || '0', 10));
                                                            setHeaderCount(next);
                                                            const total = next + bodyCount;
                                                            if (templateParams.length < total) {
                                                                setTemplateParams([...templateParams, ...Array(total - templateParams.length).fill('')]);
                                                            } else if (templateParams.length > total) {
                                                                setTemplateParams(templateParams.slice(0, total));
                                                            }
                                                        }}
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-xs mb-1">BODY params</label>
                                                    <Input
                                                        type="number"
                                                        min={0}
                                                        value={bodyCount}
                                                        onChange={(e) => {
                                                            const next = Math.max(0, parseInt(e.target.value || '0', 10));
                                                            setBodyCount(next);
                                                            const total = headerCount + next;
                                                            if (templateParams.length < total) {
                                                                setTemplateParams([...templateParams, ...Array(total - templateParams.length).fill('')]);
                                                            } else if (templateParams.length > total) {
                                                                setTemplateParams(templateParams.slice(0, total));
                                                            }
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {(paramMeta.length > 0 || headerCount + bodyCount > 0) && (
                                        <>
                                            <p className="text-xs text-gray-600">This template requires {(paramMeta.length > 0 ? paramMeta.length : headerCount + bodyCount)} parameter(s)</p>
                                            {(paramMeta.length > 0 ? paramMeta : [
                                                ...Array.from({ length: headerCount }, (_, i) => ({ component: 'HEADER' as const, number: i + 1 })),
                                                ...Array.from({ length: bodyCount }, (_, i) => ({ component: 'BODY' as const, number: i + 1 }))
                                            ]).map((meta, idx) => {
                                                const val = templateParams[idx] ?? '';
                                                const label = `${meta.component} Param {{${meta.number}}}`;
                                                return (
                                                    <div key={`${meta.component}-${meta.number}-${idx}`} className="border rounded p-2 bg-gray-50">
                                                        <label className="block text-xs mb-1">{label}</label>
                                                        <Input
                                                            value={val}
                                                            onChange={(e) => {
                                                                const arr = [...templateParams];
                                                                arr[idx] = e.target.value;
                                                                setTemplateParams(arr);
                                                            }}
                                                            placeholder={`Enter value for {{${meta.number}}} (${meta.component})`}
                                                        />
                                                        <p className="text-[10px] text-gray-500 mt-1">Used in: {meta.component}</p>
                                                    </div>
                                                );
                                            })}
                                            {((paramMeta.length > 0 ? paramMeta.length : headerCount + bodyCount) > 0) && templateParams.slice(0, (paramMeta.length > 0 ? paramMeta.length : headerCount + bodyCount)).some((p) => (p ?? '').trim() === '') && (
                                                <p className="text-xs text-red-600">Fill all parameter values before sending</p>
                                            )}
                                        </>
                                    )}
                                </div>
                            )}
                            <div className="flex justify-end gap-2 mt-4">
                                <Button
                                    disabled={!selectedTemplate || sendingTemplate || (headerRequiresMedia && !headerMediaId.trim()) || (((paramMeta.length > 0 ? paramMeta.length : headerCount + bodyCount) > 0) && templateParams.slice(0, (paramMeta.length > 0 ? paramMeta.length : headerCount + bodyCount)).some((p) => (p ?? '').trim() === ''))}
                                    onClick={async () => {
                                        if (!selectedTemplate) return;
                                        setSendingTemplate(true);
                                        const formData = new FormData();
                                        formData.append("wa_id", waId);
                                        formData.append("type", "template");
                                        // Add empty body for compatibility with some backends
                                        formData.append("body", "");
                                        formData.append("template_name", selectedTemplate.name);
                                        formData.append("language", selectedTemplate.language || "en_US");
                                        // Backend expectations: enforce counts and allow auto-fix
                                        formData.append("template_auto_fix", "true");
                                        formData.append("template_enforce_count", "true");
                                        // If header requires media, include media id explicitly
                                        if (headerRequiresMedia && headerMediaId.trim()) {
                                            formData.append("template_media_id", headerMediaId.trim());
                                        }
                                        // Send params in the order: HEADER params first, then BODY params (as displayed)
                                        const effectiveMeta = (paramMeta.length > 0 ? paramMeta : [
                                            ...Array.from({ length: headerCount }, (_, i) => ({ component: 'HEADER' as const, number: i + 1 })),
                                            ...Array.from({ length: bodyCount }, (_, i) => ({ component: 'BODY' as const, number: i + 1 })),
                                        ]);
                                        if (effectiveMeta.length > 0) {
                                            const finalParams = templateParams.slice(0, effectiveMeta.length).map((p) => (p ?? '').trim());
                                            // Combined list for compatibility
                                            formData.append("template_params", finalParams.join(","));

                                            // Explicit header/body lists to satisfy backends that split by component
                                            const headerValues: string[] = [];
                                            const bodyValues: string[] = [];
                                            effectiveMeta.forEach((m, i) => {
                                                (m.component === 'HEADER' ? headerValues : bodyValues).push(finalParams[i] ?? '');
                                            });
                                            // Some backends expect header param COUNT as integer
                                            formData.append("template_header_params", String(headerValues.length));
                                            // Provide expected counts for enforcement on backend
                                            formData.append("template_header_expected", String(headerValues.length));
                                            formData.append("template_body_expected", String(bodyValues.length));
                                            console.log("Template params → header:", headerValues, "body:", bodyValues, "all:", finalParams);
                                        }
                                        if (peer) {
                                            formData.append("peer", peer);
                                        }
                                        try {
                                            await api.post("/secret/send-message", formData, {
                                                headers: { "Content-Type": "multipart/form-data" }
                                            });
                                            toast.success("Template sent!");
                                            // Optimistically show in chat window
                                            onTemplateSent?.(selectedTemplate.name);
                                            setTemplateDialogOpen(false);
                                            setSelectedTemplate(null);
                                            setTemplateParams([]);
                                            setParamMeta([]);
                                            setHeaderMediaId("");
                                        } catch (err: any) {
                                            const msg = err?.response?.data?.error?.message || err?.message || "Failed to send template";
                                            console.error("Template send error:", err?.response?.data || err);
                                            toast.error(msg);
                                        } finally {
                                            setSendingTemplate(false);
                                        }
                                    }}
                                    className="bg-[#00b2bb] text-white"
                                >
                                    Send Template
                                </Button>
                            </div>
                        </>
                    )}
                </DialogContent>
            </Dialog>

            {/* Quick Replies Dialog */}
            <Dialog open={quickRepliesOpen} onOpenChange={setQuickRepliesOpen}>
                <DialogContent className="sm:max-w-[720px]">
                    <DialogHeader>
                        <DialogTitle>Quick replies</DialogTitle>
                        <p className="text-sm text-gray-500">
                            Save and reuse the most common answers for faster responses.
                        </p>
                    </DialogHeader>
                    <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-3">
                            {quickRepliesLoading ? (
                                <div className="flex items-center justify-center py-8 text-gray-500">
                                    <Loader2 className="h-5 w-5 animate-spin" />
                                </div>
                            ) : quickReplies.length === 0 ? (
                                <div className="rounded-lg border border-dashed p-4 text-center text-sm text-gray-500">
                                    No quick replies yet. Use the form to add your first one.
                                </div>
                            ) : (
                                <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                                    {quickReplies.map((reply) => (
                                        <div key={reply.id} className="rounded-lg border bg-white/80 p-3 shadow-sm">
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <p className="text-sm font-semibold text-gray-900">{reply.title}</p>
                                                    {reply.category && (
                                                        <span className="mt-1 inline-flex items-center rounded-full bg-[#e5f6f7] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[#008a91]">
                                                            {reply.category}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <Button size="sm" variant="outline" onClick={() => handleApplyQuickReply(reply)}>
                                                        Use
                                                    </Button>
                                                    <Button
                                                        size="icon"
                                                        variant="ghost"
                                                        aria-label="Delete quick reply"
                                                        disabled={deletingQuickReplyId === reply.id}
                                                        onClick={() => handleDeleteQuickReply(reply.id)}
                                                    >
                                                        {deletingQuickReplyId === reply.id ? (
                                                            <Loader2 className="h-4 w-4 animate-spin" />
                                                        ) : (
                                                            <Trash2 className="h-4 w-4" />
                                                        )}
                                                    </Button>
                                                </div>
                                            </div>
                                            <p className="mt-2 max-h-32 overflow-y-auto text-xs text-gray-600 whitespace-pre-wrap">
                                                {reply.content}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                        <div className="space-y-2 rounded-lg border bg-gray-50 p-3">
                            <p className="text-sm font-semibold text-gray-900">Create quick reply</p>
                            <Input
                                value={quickReplyForm.title}
                                onChange={(e) => setQuickReplyForm((prev) => ({ ...prev, title: e.target.value }))}
                                placeholder="Title (e.g., Consultation Fee)"
                                maxLength={255}
                            />
                            <Input
                                value={quickReplyForm.category}
                                onChange={(e) => setQuickReplyForm((prev) => ({ ...prev, category: e.target.value }))}
                                placeholder="Category (optional)"
                                maxLength={120}
                            />
                            <Textarea
                                value={quickReplyForm.content}
                                onChange={(e) => setQuickReplyForm((prev) => ({ ...prev, content: e.target.value }))}
                                rows={7}
                                placeholder="Message content"
                                maxLength={2000}
                            />
                            <Button
                                className="w-full bg-[#00b2bb] text-white hover:bg-[#00949c]"
                                disabled={quickReplySaving || !quickReplyForm.title.trim() || !quickReplyForm.content.trim()}
                                onClick={handleCreateQuickReply}
                            >
                                {quickReplySaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Save quick reply
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Location Picker Dialog */}
            <Dialog open={isLocationDialogOpen} onOpenChange={setIsLocationDialogOpen}>
                <DialogContent className="sm:max-w-[600px]">
                    <DialogHeader>
                        <DialogTitle>Select Location</DialogTitle>
                        <p className="text-sm text-gray-500">Click on the map to place a marker or use your current location.</p>
                    </DialogHeader>
                    <div className="h-[400px] w-full relative z-0">
                        <MapContainer
                            center={[17.4065, 78.4772]}
                            zoom={13}
                            scrollWheelZoom={true}
                            style={{ height: '100%', width: '100%' }}
                        >
                            <TileLayer
                                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            />
                            {locationMarker && <Marker position={locationMarker} />}
                            <LocationMarker setLocationMarker={setLocationMarker} />
                        </MapContainer>
                    </div>
                    <div className="flex justify-between items-center mt-4">
                        <div className="flex flex-col">
                            {locationMarker ? (
                                <>
                                    <p className="text-sm font-medium">Selected Coordinates:</p>
                                    <p className="text-xs text-gray-600">
                                        Lat: {locationMarker.lat.toFixed(6)}, Lng: {locationMarker.lng.toFixed(6)}
                                    </p>
                                </>
                            ) : (
                                <p className="text-sm text-gray-500">No location selected.</p>
                            )}
                        </div>
                        <div className="flex gap-2">
                            <Button onClick={handleGetCurrentLocation} variant="outline" className="flex items-center gap-2">
                                <LocateFixed className="h-4 w-4" />
                                Current Location
                            </Button>
                            <Button
                                onClick={handleSendLocation}
                                disabled={!locationMarker || loading}
                                className="bg-[#00b2bb] text-white hover:bg-[#009b9f]"
                            >
                                Send Location
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}