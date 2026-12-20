import { createFileRoute } from "@tanstack/react-router";
import { isFreshPhoto, publicPhotoHeaders } from "@/lib/photo-cache";

export const Route = createFileRoute("/api/public/hero-photo/$filename")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        if (!/^[a-f0-9-]{36}\.jpg$/.test(params.filename))
          return new Response("Not found", { status: 404 });
        try {
          const { heroPublicClient } = await import("@/lib/hero-slides.server");
          const db = await heroPublicClient();
          const { data: slide, error: readError } = await db
            .from("hero_slides")
            .select("id")
            .eq("image_url", `/api/public/hero-photo/${params.filename}`)
            .limit(1);
          if (readError || !slide?.length) return new Response("Not found", { status: 404 });
          if (isFreshPhoto(request, params.filename))
            return new Response(null, {
              status: 304,
              headers: publicPhotoHeaders(params.filename),
            });
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data, error } = await supabaseAdmin.storage
            .from("product-images")
            .download(params.filename);
          if (error || !data) return new Response("Not found", { status: 404 });
          return new Response(data, {
            headers: { "Content-Type": "image/jpeg", ...publicPhotoHeaders(params.filename) },
          });
        } catch {
          return new Response("Unavailable", { status: 503 });
        }
      },
    },
  },
});
