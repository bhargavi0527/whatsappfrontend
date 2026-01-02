import { useState, useCallback, useEffect } from 'react';
import type { Notification } from '../components/Notifications/NotificationCenter';

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [permission, setPermission] = useState<NotificationPermission>('default');

  // Request notification permission on mount
  useEffect(() => {
    try {
      if ('Notification' in window && typeof Notification !== 'undefined') {
        setPermission(Notification.permission);
      } else {
        setPermission('denied');
      }
    } catch (error) {
      console.warn('Notification API not available:', error);
      setPermission('denied');
    }
  }, []);

  const requestPermission = useCallback(async () => {
    try {
      if ('Notification' in window && typeof Notification !== 'undefined' && Notification.permission === 'default') {
        const result = await Notification.requestPermission();
        setPermission(result);
        return result === 'granted';
      }
      return 'Notification' in window && typeof Notification !== 'undefined' && Notification.permission === 'granted';
    } catch (error) {
      console.warn('Error requesting notification permission:', error);
      return false;
    }
  }, []);

  const showBrowserNotification = useCallback(
    async (notification: Notification) => {
      try {
        // Only show if permission is granted
        if ('Notification' in window && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          // Get SVG logo as data URI
          const svgLogo = `data:image/svg+xml;base64,${btoa(`<?xml version="1.0" encoding="UTF-8"?>
<svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
  <circle cx="16" cy="16" r="14" stroke="#00b2b8" stroke-width="4" fill="none"/>
</svg>`)}`;
          
          const browserNotification = new Notification(notification.title, {
            body: notification.message,
            icon: svgLogo, // Oliva logo SVG as data URI
            badge: svgLogo, // Oliva logo badge SVG as data URI
            tag: notification.id, // Prevent duplicate notifications
            requireInteraction: false,
            silent: false,
          });

          // Auto-close after 5 seconds
          setTimeout(() => {
            browserNotification.close();
          }, 5000);

          // Handle click on notification
          browserNotification.onclick = () => {
            window.focus();
            browserNotification.close();
            // Trigger custom click handler if needed
            if (notification.waId) {
              // Dispatch custom event that can be listened to
              window.dispatchEvent(
                new CustomEvent('notification-click', { detail: { waId: notification.waId } })
              );
            }
          };
        } else if ('Notification' in window && typeof Notification !== 'undefined' && Notification.permission === 'default') {
          // Request permission if not yet requested
          await requestPermission();
        }
      } catch (error) {
        console.warn('Error showing browser notification:', error);
      }
    },
    [requestPermission]
  );

  // Play sound notification
  const playNotificationSound = useCallback(() => {
    try {
      // Create a pleasant notification sound using Web Audio API
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      // Create a pleasant two-tone chime
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
      oscillator.frequency.setValueAtTime(1000, audioContext.currentTime + 0.1);
      oscillator.type = 'sine';

      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);

      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.3);
    } catch (error) {
      // Fallback: Try HTML5 audio if Web Audio API fails
      try {
        // Create a simple beep sound
        const audio = new Audio();
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        const buffer = audioContext.createBuffer(1, audioContext.sampleRate * 0.3, audioContext.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < buffer.length; i++) {
          data[i] = Math.sin(2 * Math.PI * 800 * i / audioContext.sampleRate) * 0.3;
        }
        const source = audioContext.createBufferSource();
        source.buffer = buffer;
        source.connect(audioContext.destination);
        source.start();
      } catch (e) {
        console.warn('Could not play notification sound:', e);
      }
    }
  }, []);

  const addNotification = useCallback(
    async (notification: Omit<Notification, 'id' | 'timestamp'>) => {
      const newNotification: Notification = {
        ...notification,
        id: `${Date.now()}-${Math.random()}`,
        timestamp: new Date(),
      };

      setNotifications((prev) => [newNotification, ...prev]);

      // Play sound notification
      playNotificationSound();

      // Show browser notification if page is not focused
      if (document.hidden || !document.hasFocus()) {
        await showBrowserNotification(newNotification);
      }

      return newNotification.id;
    },
    [showBrowserNotification, playNotificationSound]
  );

  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const clearAll = useCallback(() => {
    setNotifications([]);
  }, []);

  return {
    notifications,
    addNotification,
    dismissNotification,
    clearAll,
    requestPermission,
    permission,
  };
}

