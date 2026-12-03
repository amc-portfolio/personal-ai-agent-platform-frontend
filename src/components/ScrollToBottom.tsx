interface ScrollToBottomProps {
    isHidden: boolean;
    onClick: () => void;
}

export function ScrollToBottom({ isHidden, onClick }: ScrollToBottomProps) {
    if (isHidden) return null;

    return (
        <button
            type="button"
            onClick={onClick}
            className="scroll-to-bottom"
            aria-label="Scroll to latest message"
        >
            <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                aria-hidden="true"
            >
                <path d="M12 5v14" />
                <path d="m19 12-7 7-7-7" />
            </svg>
        </button>
    );
}