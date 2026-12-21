import { defineCliConfig } from "sanity/cli";

export default defineCliConfig({
  api: {
    projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? "",
    dataset: process.env.SANITY_STUDIO_DATASET || "production",
  },
  studioHost: "wedoura",
  deployment: {
    appId: "laa76hykhb1ixb0758aro26o",
  },
});
