import type { Plugin } from "vite";

/** Compiles JSX to calls into `feather/jsx-runtime`. */
export default function feather(): Plugin {
  return {
    name: "feather",
    config() {
      return {
        oxc: {
          jsx: {
            runtime: "automatic",
            importSource: "feather",
          },
        },
      };
    },
  };
}
