import { createFileRoute } from "@tanstack/react-router";

// Says only whether the picture converter loads on this server.
export const Route = createFileRoute("/api/image-health")({
  server: {
    handlers: {
      GET: async () => {
        let ok = false;
        try {
          const { default: sharp } = await import("sharp");
          await sharp({ create: { width: 1, height: 1, channels: 3, background: "#000" } })
            .webp()
            .toBuffer();
          ok = true;
        } catch (error) {
          console.error("[images] converter not available", error);
        }
        return Response.json(
          { ok },
          { status: ok ? 200 : 503, headers: { "cache-control": "no-store" } },
        );
      },
    },
  },
});
