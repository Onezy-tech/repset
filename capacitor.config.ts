import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "in.repset.app",
  appName: "RepSet",

  // This can be anything valid; it will NOT be used because server.url is set
  webDir: "public",

  server: {
    url: "https://repset.in",
    cleartext: false,
  },
};

export default config;
