// import type { NextConfig } from "next";

// const nextConfig: NextConfig = {
//   /* config options here */
//   turbopack: {
//     rules: {
//       "*.css": {
//         loaders: ["@tailwindcss/turbopack"],
//         as: "*.css",
//       },
//     },
//   },
// };

// export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Development assets and WebSockets must accept the configured tunnel host.
  allowedDevOrigins:
    process.env.NODE_ENV === "development" && process.env.BETTER_AUTH_URL
      ? [new URL(process.env.BETTER_AUTH_URL).hostname]
      : [],
};

export default nextConfig;
