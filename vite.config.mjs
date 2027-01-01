import { defineConfig } from "vite";
import quotes from "./api/quotes.js";
import deskfeed from "./api/deskfeed.js";

function attach(server) {
  server.middlewares.use("/quotes", quotes);
  server.middlewares.use("/deskfeed", deskfeed);
}

export default defineConfig({
  plugins: [
    { name: "feeds", configureServer: attach, configurePreviewServer: attach },
  ],
});
