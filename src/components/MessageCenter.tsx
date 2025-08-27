import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MessageSquare, Send, User, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface Message {
  id: string;
  content: string;
  sender_id: string;
  receiver_id: string;
  is_read: boolean;
  created_at: string;
  sender_profile: {
    full_name: string;
  };
  receiver_profile: {
    full_name: string;
  };
}

interface Conversation {
  property_id: string;
  property_title: string;
  other_user_id: string;
  other_user_name: string;
  last_message: string;
  last_message_time: string;
  unread_count: number;
}

interface MessageCenterProps {
  propertyId?: string;
  receiverId?: string;
  propertyTitle?: string;
}

const MessageCenter: React.FC<MessageCenterProps> = ({ propertyId, receiverId, propertyTitle }) => {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user) {
      fetchConversations();
    }
  }, [user]);

  useEffect(() => {
    if (selectedConversation) {
      fetchMessages(selectedConversation);
    }
  }, [selectedConversation]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Auto-select conversation if propertyId and receiverId are provided
  useEffect(() => {
    if (propertyId && receiverId) {
      setSelectedConversation(propertyId);
    }
  }, [propertyId, receiverId]);

  const fetchConversations = async () => {
    if (!user) return;

    // Get all messages involving this user - simplified query
    const { data: messageData, error } = await supabase
      .from('messages')
      .select('property_id, sender_id, receiver_id, content, created_at, is_read')
      .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching conversations:', error);
      return;
    }

    // Get property and user data separately
    const propertyIds = [...new Set(messageData?.map(m => m.property_id))];
    const userIds = [...new Set(messageData?.flatMap(m => [m.sender_id, m.receiver_id]))];

    const [propertiesRes, usersRes] = await Promise.all([
      supabase.from('properties').select('id, title').in('id', propertyIds),
      supabase.from('profiles').select('user_id, full_name').in('user_id', userIds)
    ]);

    const propertiesMap = new Map(propertiesRes.data?.map(p => [p.id, p]) || []);
    const usersMap = new Map(usersRes.data?.map(u => [u.user_id, u]) || []);

    // Group messages by property and other user
    const conversationMap = new Map<string, Conversation>();

    messageData?.forEach((message: any) => {
      const isUserSender = message.sender_id === user.id;
      const otherUserId = isUserSender ? message.receiver_id : message.sender_id;
      const otherUserName = usersMap.get(otherUserId)?.full_name || 'Unknown';
      
      const key = `${message.property_id}-${otherUserId}`;
      
      if (!conversationMap.has(key)) {
        conversationMap.set(key, {
          property_id: message.property_id,
          property_title: propertiesMap.get(message.property_id)?.title || 'Unknown Property',
          other_user_id: otherUserId,
          other_user_name: otherUserName,
          last_message: message.content,
          last_message_time: message.created_at,
          unread_count: 0
        });
      }

      // Count unread messages
      if (!message.is_read && message.receiver_id === user.id) {
        const conv = conversationMap.get(key)!;
        conv.unread_count += 1;
      }
    });

    setConversations(Array.from(conversationMap.values()));
  };

  const fetchMessages = async (conversationKey: string) => {
    if (!user) return;

    const [propertyId, otherUserId] = conversationKey.split('-');
    
    const { data, error } = await supabase
      .from('messages')
      .select('id, content, sender_id, receiver_id, is_read, created_at')
      .eq('property_id', propertyId)
      .or(`and(sender_id.eq.${user.id},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${user.id})`)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error fetching messages:', error);
    } else {
      // Transform data to match interface
      const messagesWithProfiles = data?.map(msg => ({
        ...msg,
        sender_profile: { full_name: 'User' },
        receiver_profile: { full_name: 'User' }
      })) || [];
      
      setMessages(messagesWithProfiles);
      
      // Mark messages as read
      await supabase
        .from('messages')
        .update({ is_read: true })
        .eq('property_id', propertyId)
        .eq('sender_id', otherUserId)
        .eq('receiver_id', user.id)
        .eq('is_read', false);
      
      // Refresh conversations to update unread count
      fetchConversations();
    }
  };

  const sendMessage = async () => {
    if (!user || !newMessage.trim() || !selectedConversation) return;

    const [propertyId, otherUserId] = selectedConversation.split('-');
    
    setIsLoading(true);

    try {
      const { error } = await supabase
        .from('messages')
        .insert({
          property_id: propertyId,
          sender_id: user.id,
          receiver_id: otherUserId || receiverId,
          content: newMessage.trim()
        });

      if (error) throw error;

      setNewMessage('');
      fetchMessages(selectedConversation);
      fetchConversations();
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    } finally {
      setIsLoading(false);
    }
  };

  const startNewConversation = async () => {
    if (!user || !propertyId || !receiverId || !newMessage.trim()) return;

    setIsLoading(true);

    try {
      const { error } = await supabase
        .from('messages')
        .insert({
          property_id: propertyId,
          sender_id: user.id,
          receiver_id: receiverId,
          content: newMessage.trim()
        });

      if (error) throw error;

      setNewMessage('');
      const newConversationKey = `${propertyId}-${receiverId}`;
      setSelectedConversation(newConversationKey);
      fetchConversations();
      toast.success('Message sent successfully!');
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    } finally {
      setIsLoading(false);
    }
  };

  if (!user) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center text-muted-foreground">
            <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Please log in to access messages</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-[600px]">
      {/* Conversations List */}
      <Card className="md:col-span-1">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Conversations
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="h-[500px]">
            {conversations.length === 0 ? (
              <div className="p-4 text-center text-muted-foreground">
                <p>No conversations yet</p>
              </div>
            ) : (
              conversations.map((conv) => {
                const conversationKey = `${conv.property_id}-${conv.other_user_id}`;
                return (
                  <button
                    key={conversationKey}
                    onClick={() => setSelectedConversation(conversationKey)}
                    className={`w-full p-4 text-left border-b hover:bg-muted transition-colors ${
                      selectedConversation === conversationKey ? 'bg-muted' : ''
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <p className="font-medium truncate">{conv.property_title}</p>
                        {conv.unread_count > 0 && (
                          <Badge variant="destructive" className="text-xs">
                            {conv.unread_count}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {conv.other_user_name}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {conv.last_message}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(conv.last_message_time), 'MMM dd, HH:mm')}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Messages */}
      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle>
            {selectedConversation
              ? conversations.find(c => `${c.property_id}-${c.other_user_id}` === selectedConversation)?.property_title || propertyTitle
              : 'Select a conversation'
            }
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Messages List */}
          <ScrollArea className="h-[350px] border rounded-lg p-4">
            {messages.length === 0 && selectedConversation ? (
              <div className="text-center text-muted-foreground py-8">
                <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No messages yet. Start the conversation!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${
                      message.sender_id === user.id ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    <div
                      className={`max-w-[70%] p-3 rounded-lg ${
                        message.sender_id === user.id
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted'
                      }`}
                    >
                      <p className="text-sm">{message.content}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Clock className="h-3 w-3 opacity-50" />
                        <span className="text-xs opacity-75">
                          {format(new Date(message.created_at), 'HH:mm')}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
            )}
          </ScrollArea>

          {/* Message Input */}
          {(selectedConversation || (propertyId && receiverId)) && (
            <div className="flex gap-2">
              <Textarea
                placeholder="Type your message..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    selectedConversation ? sendMessage() : startNewConversation();
                  }
                }}
                className="min-h-[60px]"
              />
              <Button
                onClick={selectedConversation ? sendMessage : startNewConversation}
                disabled={!newMessage.trim() || isLoading}
                size="icon"
                className="self-end"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default MessageCenter;