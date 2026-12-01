import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  base: "/erp/admin/",
  plugins: [react(), tailwindcss()],
  build: {
    outDir: "../../deploy/erp/admin",
    emptyOutDir: true,
  },
});
