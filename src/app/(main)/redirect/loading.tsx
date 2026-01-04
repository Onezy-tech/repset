import UnifiedLoader from "@/components/ui/UnifiedLoader";

const Loading = () => {
  return (
    <UnifiedLoader
      variant="fullscreen"
      showText={true}
      customText="Taking you to your dashboard..."
    />
  );
};

export default Loading;
