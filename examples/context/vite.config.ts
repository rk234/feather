import tailwindcss from "@tailwindcss/vite";
import feather from "feather/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [feather(), tailwindcss()],
});
