import React, { useEffect, useState, useRef } from 'react';
import { api } from "@/lib/api.ts";

const VideoViewer = ({ body, messageId, mediaUrl }) => {
    const [videoUrl, setVideoUrl] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [hasLoaded, setHasLoaded] = useState(false);
    const observerRef = useRef<IntersectionObserver | null>(null);
    const containerRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        // Debug logging
        console.log('[VideoViewer] Props:', { messageId, mediaUrl, hasLoaded });
        
        // If mediaUrl is provided directly (from WebSocket), use it
        if (mediaUrl && !hasLoaded) {
            console.log('[VideoViewer] Using mediaUrl directly:', mediaUrl);
            setVideoUrl(mediaUrl);
            setHasLoaded(true);
            return;
        }

        // Otherwise, fetch using media_id
        if (!messageId || hasLoaded) {
            if (!messageId) {
                console.warn('[VideoViewer] No messageId provided');
            }
            return;
        }

        const observer = new IntersectionObserver(
            async (entries) => {
                const [entry] = entries;
                if (entry.isIntersecting) {
                    setLoading(true);
                    try {
                        console.log('[VideoViewer] Fetching video with media_id:', messageId);
                        // Use media_id to download video from WhatsApp
                        const response = await api.get(`/secret/download/${messageId}`, {
                            responseType: 'blob',
                        });
                        if (response.data) {
                            const url = URL.createObjectURL(response.data);
                            console.log('[VideoViewer] Video loaded successfully');
                            setVideoUrl(url);
                            setHasLoaded(true);
                        } else {
                            throw new Error('Empty response');
                        }
                    } catch (err) {
                        console.error('[VideoViewer] Video fetch failed:', err);
                        setError('Could not load video. Please try again.');
                    } finally {
                        setLoading(false);
                        observer.disconnect();
                    }
                }
            },
            {
                root: null,
                rootMargin: '0px',
                threshold: 0.1,
            }
        );

        if (containerRef.current) {
            observer.observe(containerRef.current);
            observerRef.current = observer;
        }

        return () => {
            if (observerRef.current) {
                observerRef.current.disconnect();
            }
            if (videoUrl) {
                URL.revokeObjectURL(videoUrl);
            }
        };
    }, [messageId, mediaUrl, hasLoaded]);

    return (
        <>
            <div ref={containerRef} className="flex items-center justify-center p-4 min-h-[200px]">
                {loading && <p className="text-gray-500 italic">Loading video...</p>}
                {error && <p className="text-red-500">{error}</p>}
                {!loading && videoUrl && (
                    <video
                        controls
                        className="rounded shadow-lg max-w-full h-auto border border-gray-300"
                        style={{ maxWidth: '400px', maxHeight: '400px' }}
                    >
                        <source src={videoUrl} type="video/mp4" />
                        Your browser does not support the video tag.
                    </video>
                )}
            </div>
            {body && <p className="text-xs text-right">{body}</p>}
        </>
    );
};

export default VideoViewer;

