
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sparkles, ThumbsUp, ThumbsDown } from "lucide-react";

interface SuggestedReply {
  id: string;
  text: string;
  confidence: number;
  tone: 'professional' | 'friendly' | 'helpful';
}

const suggestedReplies: SuggestedReply[] = [
  {
    id: '1',
    text: "I apologize for the inconvenience. Let me check your order status and get back to you with an update within the next hour.",
    confidence: 92,
    tone: 'professional'
  },
  {
    id: '2',
    text: "Thanks for reaching out! I'd be happy to help you track your order. Could you share your order number?",
    confidence: 88,
    tone: 'friendly'
  },
  {
    id: '3',
    text: "I understand your concern about the delivery delay. Let me investigate this immediately and provide you with accurate information.",
    confidence: 85,
    tone: 'helpful'
  }
];

interface AIReplySuggestionsProps {
  onSelectReply: (reply: string) => void;
}

export function AIReplySuggestions({ onSelectReply }: AIReplySuggestionsProps) {
  const getToneColor = (tone: string) => {
    switch (tone) {
      case 'professional': return 'bg-blue-100 text-blue-800';
      case 'friendly': return 'bg-green-100 text-green-800';
      case 'helpful': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Card className="shadow-sm border-0">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg font-semibold flex items-center">
          <Sparkles className="w-5 h-5 mr-2 text-purple-500" />
          AI Suggested Replies
        </CardTitle>
        <p className="text-sm text-gray-500">Smart responses based on context</p>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {suggestedReplies.map(reply => (
            <div key={reply.id} className="p-4 border rounded-lg hover:bg-gray-50 transition-colors">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <Badge className={getToneColor(reply.tone)}>
                    {reply.tone}
                  </Badge>
                  <Badge variant="outline" className="text-xs">
                    {reply.confidence}% confidence
                  </Badge>
                </div>
                <div className="flex items-center space-x-1">
                  <Button size="sm" variant="ghost" className="p-1 h-auto">
                    <ThumbsUp className="w-3 h-3" />
                  </Button>
                  <Button size="sm" variant="ghost" className="p-1 h-auto">
                    <ThumbsDown className="w-3 h-3" />
                  </Button>
                </div>
              </div>
              <p className="text-sm text-gray-700 mb-3">{reply.text}</p>
              <Button
                size="sm"
                className="w-full bg-green-500 hover:bg-green-600"
                onClick={() => onSelectReply(reply.text)}
              >
                Use This Reply
              </Button>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
