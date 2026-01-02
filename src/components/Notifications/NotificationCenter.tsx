import React, { useState, useEffect } from 'react';
import { X, MessageSquare, Bell, BellOff } from 'lucide-react';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Avatar, AvatarFallback } from '../ui/avatar';
import { cn } from '@/lib/utils';

export type Notification = {
  id: string;
  title: string;
  message: string;
  waId: string;
  customerName?: string;
  timestamp: Date;
  type: 'message' | 'system';
};

interface NotificationCenterProps {
  notifications: Notification[];
  onDismiss: (id: string) => void;
  onNotificationClick: (waId: string) => void;
  onClearAll: () => void;
}

export function NotificationCenter({
  notifications,
  onDismiss,
  onNotificationClick,
  onClearAll,
}: NotificationCenterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [hasNewNotification, setHasNewNotification] = useState(false);
  const [prevNotificationCount, setPrevNotificationCount] = useState(0);

  // Detect new notifications and trigger animations
  useEffect(() => {
    const currentCount = notifications?.length || 0;
    if (currentCount > prevNotificationCount && currentCount > 0) {
      // New notification arrived
      setHasNewNotification(true);
      // Stop pulsing after 3 seconds
      const timer = setTimeout(() => setHasNewNotification(false), 3000);
      setPrevNotificationCount(currentCount);
      return () => clearTimeout(timer);
    } else {
      setPrevNotificationCount(currentCount);
    }
  }, [notifications?.length, prevNotificationCount]);

  // Auto-dismiss notifications after 8 seconds (increased from 5)
  useEffect(() => {
    if (!notifications || notifications.length === 0) return;
    
    const timers: NodeJS.Timeout[] = [];
    notifications.forEach((notification) => {
      if (notification && notification.id) {
        const timer = setTimeout(() => {
          onDismiss(notification.id);
        }, 8000);
        timers.push(timer);
      }
    });
    return () => {
      timers.forEach(timer => clearTimeout(timer));
    };
  }, [notifications, onDismiss]);

  const unreadCount = notifications?.length || 0;

  if ((!notifications || notifications.length === 0) && !isOpen) {
    return null;
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      {/* Notification Bell Button - Much Larger */}
      <Button
        variant="outline"
        size="icon"
        className={cn(
          "relative h-16 w-16 rounded-full shadow-2xl bg-white hover:bg-gray-50 border-3 transition-all duration-300",
          unreadCount > 0 && "border-teal-500 bg-teal-50",
          hasNewNotification && unreadCount > 0 && "animate-pulse ring-4 ring-teal-300 ring-opacity-50"
        )}
        onClick={() => {
          setIsOpen(!isOpen);
          setHasNewNotification(false);
        }}
      >
        <Bell className={cn(
          "h-7 w-7 transition-transform duration-300",
          hasNewNotification && unreadCount > 0 && "animate-bounce text-teal-600"
        )} />
        {unreadCount > 0 && (
          <span className="absolute -top-2 -right-2 h-7 w-7 flex items-center justify-center rounded-full bg-red-500 text-white text-sm font-bold shadow-lg animate-pulse">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </Button>

      {/* Notification Panel - Larger */}
      {isOpen && (
        <Card className="w-96 max-w-md shadow-2xl border-2 border-teal-200 bg-white">
          <div className="p-4 border-b-2 border-teal-200 flex items-center justify-between bg-gradient-to-r from-teal-50 to-cyan-50">
            <div className="flex items-center gap-3">
              <MessageSquare className="h-5 w-5 text-teal-600" />
              <h3 className="font-bold text-base text-gray-800">
                Notifications {unreadCount > 0 && `(${unreadCount})`}
              </h3>
            </div>
            <div className="flex items-center gap-1">
              {notifications.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-xs text-gray-600 hover:text-gray-800"
                  onClick={onClearAll}
                >
                  Clear All
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={() => setIsOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="max-h-[500px] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <BellOff className="h-12 w-12 mx-auto mb-3 text-gray-400" />
                <p className="text-base">No new notifications</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    className="group p-4 hover:bg-teal-50 cursor-pointer transition-all duration-200 border-l-4 border-transparent hover:border-teal-500"
                    onClick={() => {
                      onNotificationClick(notification.waId);
                      onDismiss(notification.id);
                    }}
                  >
                    <div className="flex items-start gap-4">
                      <Avatar className="h-12 w-12 flex-shrink-0 ring-2 ring-teal-200">
                        <AvatarFallback className="bg-gradient-to-br from-teal-400 to-cyan-500 text-white text-sm font-bold">
                          {notification.customerName
                            ? notification.customerName
                                .split(' ')
                                .map((n) => n[0])
                                .join('')
                                .substring(0, 2)
                            : '?'}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="text-base font-bold text-gray-900 truncate">
                              {notification.customerName || notification.waId}
                            </p>
                            <p className="text-sm text-gray-600 mt-1 line-clamp-3 leading-relaxed">
                              {notification.message}
                            </p>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-100 hover:text-red-600"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDismiss(notification.id);
                            }}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                        <p className="text-xs text-gray-500 mt-2 font-medium">
                          {formatTime(notification.timestamp)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}

function formatTime(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (seconds < 60) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return date.toLocaleDateString();
}

