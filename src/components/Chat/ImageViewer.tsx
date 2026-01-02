import React, { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import { api } from "@/lib/api.ts";

const ImageViewer = ({body, messageId }) => {
    const [imageUrl, setImageUrl] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [hasLoaded, setHasLoaded] = useState(false); // Prevent multiple loads
    const observerRef = useRef(null);
    const containerRef = useRef(null);

    useEffect(() => {
        if (!messageId || hasLoaded) return;

        const observer = new IntersectionObserver(
            async (entries) => {
                const [entry] = entries;
                if (entry.isIntersecting) {
                    setLoading(true);
                    try {
                        const response = await api.get(`/secret/get-image?media_id=${messageId}`, {
                            responseType: 'blob',
                        });
                        const url = URL.createObjectURL(response.data);
                        setImageUrl(url);
                        setHasLoaded(true);
                    } catch (err) {
                        console.error('Image fetch failed:', err);
                        setError('Could not load image');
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
            if (imageUrl) {
                URL.revokeObjectURL(imageUrl);
            }
        };
    }, [messageId, hasLoaded]);

    return (
                <>
        <div ref={containerRef} className="flex items-center justify-center p-4 min-h-[200px]">
            {loading && <p className="text-gray-500 italic">Loading image...</p>}
            {error && <p className="text-red-500">{error}</p>}
            {!loading && imageUrl && (
                    <img
                        src={imageUrl}
                        alt="WhatsApp Media"
                        className="rounded shadow-lg max-w-full h-auto border border-gray-300"
                    />
            )}
        </div>
                    <p className="text-xs text-right">{body}</p>
                </>
    );
};

export default ImageViewer;
