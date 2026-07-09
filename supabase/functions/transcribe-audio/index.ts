import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const MAX_AUDIO_SIZE = 25 * 1024 * 1024; // 25MB

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    // --- Auth: verify JWT ---
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Missing authorization" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await callerClient.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const callerId = claimsData.claims.sub as string;

    // --- Input validation ---
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { messageId, fileUrl } = body as any;
    if (!messageId || typeof messageId !== "string" || !fileUrl || typeof fileUrl !== "string") {
      return new Response(JSON.stringify({ error: "messageId and fileUrl are required (strings)" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Validate fileUrl is from our Supabase storage (prevent SSRF)
    try {
      const parsedFileUrl = new URL(fileUrl);
      const parsedSupabaseUrl = new URL(supabaseUrl);
      
      if (parsedFileUrl.hostname !== parsedSupabaseUrl.hostname) {
        return new Response(JSON.stringify({ error: "Invalid file URL host" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    } catch (e) {
      return new Response(JSON.stringify({ error: "Malformed URL" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // --- Authorization: caller must own the message AND be a conversation member ---
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const adminClient = createClient(supabaseUrl, supabaseServiceKey);
    const { data: messageRow } = await adminClient
      .from("messages")
      .select("id, sender_id, conversation_id, type, file_url")
      .eq("id", messageId)
      .maybeSingle();

    if (!messageRow) {
      return new Response(JSON.stringify({ error: "Message not found" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (messageRow.sender_id !== callerId) {
      return new Response(JSON.stringify({ error: "Forbidden: only message author can transcribe" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (messageRow.type !== "audio") {
      return new Response(JSON.stringify({ error: "Message is not an audio message" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    // The file URL must match the one stored on the message (prevents transcribing
    // arbitrary storage objects, even within the same Supabase project).
    if (messageRow.file_url !== fileUrl) {
      return new Response(JSON.stringify({ error: "File URL does not match message" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      console.error("LOVABLE_API_KEY is not configured");
      return new Response(JSON.stringify({ error: "Transcription service unavailable" }), {
        status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Download audio file and convert to base64
    const audioResponse = await fetch(fileUrl);
    if (!audioResponse.ok) {
      return new Response(JSON.stringify({ error: "Failed to download audio" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Validate content type
    const contentType = audioResponse.headers.get("content-type") || "";
    if (!contentType.startsWith("audio/")) {
      return new Response(JSON.stringify({ error: "Invalid file type: expected audio" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const audioBuffer = await audioResponse.arrayBuffer();

    // Validate file size
    if (audioBuffer.byteLength > MAX_AUDIO_SIZE) {
      return new Response(JSON.stringify({ error: "Audio file too large (max 25MB)" }), {
        status: 413, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const base64Audio = btoa(
      new Uint8Array(audioBuffer).reduce((data, byte) => data + String.fromCharCode(byte), "")
    );

    // Determine MIME type from content-type header
    const mimeType = contentType.includes("webm") ? "audio/webm" : "audio/mpeg";

    // Use Lovable AI (Gemini) with audio input for transcription
    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content:
              "You are an audio transcription assistant. Transcribe the audio exactly as spoken, in the original language. Output ONLY the transcription text, nothing else. If the audio is unclear or empty, respond with '[áudio inaudível]'. Do not add any commentary, labels, or formatting.",
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Transcribe this audio message:",
              },
              {
                type: "input_audio",
                input_audio: {
                  data: base64Audio,
                  format: mimeType === "audio/webm" ? "webm" : "mp3",
                },
              },
            ],
          },
        ],
      }),
    });

    if (!aiResponse.ok) {
      console.error("AI gateway error:", aiResponse.status);

      if (aiResponse.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited, try again later" }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (aiResponse.status === 402) {
        return new Response(JSON.stringify({ error: "Credits exhausted" }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ error: "Transcription service error" }), {
        status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const aiData = await aiResponse.json();
    const transcription = aiData.choices?.[0]?.message?.content?.trim() || "[áudio inaudível]";

    // Update the message content with the transcription using service role
    const { error: updateError } = await adminClient
      .from("messages")
      .update({ content: transcription })
      .eq("id", messageId);

    if (updateError) {
      console.error("Failed to update message:", updateError.code);
      return new Response(JSON.stringify({ error: "Failed to save transcription", transcription }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ transcription }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("transcribe-audio error:", e);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
