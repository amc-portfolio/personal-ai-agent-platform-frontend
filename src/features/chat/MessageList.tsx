import { useEffect, useRef, useState } from 'react';
import type { Message, MessageRole } from '../../types/api.ts';
import { ScrollToBottom } from '../../components/ScrollToBottom.tsx';

interface MessageListProps {
    messages: Message[];
}

const ROLE_LABELS: Record<MessageRole, string> = {
    user: 'You',
    assistant: 'Assistant',
    tool: 'Tool',
};

export function MessageList({ messages }: MessageListProps) {
    const listRef = useRef<HTMLOListElement>(null);
    const [isHidden, setIsHidden] = useState(true);

    const handleScroll = () => {
        const list = listRef.current;

        if (!list) return;

        const isAtBottom =
            list.scrollHeight - list.scrollTop <= list.clientHeight + 1;

        setIsHidden(isAtBottom);
    };

    const scrollToBottom = () => {
        listRef.current?.scrollTo({
            top: listRef.current.scrollHeight,
            behavior: 'smooth',
        });
    };

    useEffect(() => {
        const list = listRef.current;

        if (!list) return;

        list.scrollTop = list.scrollHeight;
        handleScroll();
    }, [messages.length]);

    if (messages.length === 0) {
        return <p className="empty-state">No messages yet. Send the first one below.</p>;
    }

    return (
        <>
            <ScrollToBottom
                isHidden={isHidden}
                onClick={scrollToBottom}
            />

            <ol
                className="message-list"
                ref={listRef}
                onScroll={handleScroll}
                aria-live="polite"
                aria-label="Messages"
            >
                {messages.map((message) => (
                    <li key={message.id} className={`message message-${message.role}`}>
                        <span className="message-role">{ROLE_LABELS[message.role]}</span>
                        <p className="message-content">{message.content}</p>
                        <time className="message-time" dateTime={message.created_at}>
                            {new Date(message.created_at).toLocaleString()}
                        </time>
                    </li>
                ))}
            </ol>
        </>
    );
}