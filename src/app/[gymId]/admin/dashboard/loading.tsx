import UnifiedLoader from "@/components/ui/UnifiedLoader";

const Loading = () => {
    return (
        <UnifiedLoader
            variant="fullscreen"
            showText={true}
            customText="Loading your dashboard..."
        />
    );
};

export default Loading;
