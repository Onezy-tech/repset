import React from "react";
import Loader from "@/components/ui/Loader";

const Loading = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex flex-col items-center space-y-4">
        <Loader />
        <p className="text-muted-foreground text-sm">Redirecting you to the right place...</p>
      </div>
    </div>
  );
};

export default Loading;
