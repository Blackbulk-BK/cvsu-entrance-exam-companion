import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getGeminiKey } from "@/lib/ai/providers";

const TtsSchema = z.object({
  text: z.string().trim().min(1).max(3500),
});

function stripMarkdownForSpeech(input: string): string {
  return input
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/[_~>|]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 2200);
}

function buildWavFromPcm16(pcmBytes: Uint8Array, sampleRate = 24000, channels = 1): Uint8Array {
  const byteRate = sampleRate * channels * 2;
  const blockAlign = channels * 2;
  const wav = new Uint8Array(44 + pcmBytes.length);
  const view = new DataView(wav.buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      wav[offset + i] = str.charCodeAt(i);
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + pcmBytes.length, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // AudioFormat = PCM
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true); // BitsPerSample
  writeStr(36, "data");
  view.setUint32(40, pcmBytes.length, true);
  wav.set(pcmBytes, 44);
  return wav;
}

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = TtsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid TTS text." }, { status: 400 });
    }

    const spokenText = stripMarkdownForSpeech(parsed.data.text);
    if (!spokenText) {
      return NextResponse.json({ error: "Empty text after formatting." }, { status: 400 });
    }

    // 1. Primary: Fish Audio with configured voice ID
    const fishKey = process.env.FISH_AUDIO_API_KEY;
    const fishVoiceId = process.env.FISH_AUDIO_VOICE_ID;
    if (fishKey && fishVoiceId) {
      try {
        const fishRes = await fetch("https://api.fish.audio/v1/tts", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${fishKey}`,
            "Content-Type": "application/json",
            model: "s1",
          },
          body: JSON.stringify({
            text: spokenText,
            reference_id: fishVoiceId,
            format: "mp3",
          }),
          signal: AbortSignal.timeout(18_000),
        });

        if (fishRes.ok) {
          const audioBuf = await fishRes.arrayBuffer();
          return new NextResponse(audioBuf, {
            status: 200,
            headers: {
              "Content-Type": "audio/mpeg",
              "X-TTS-Provider": "fish-audio",
              "Cache-Control": "no-store",
            },
          });
        }
      } catch {
        // Fall through to Gemini TTS
      }
    }

    // 2. Smooth Informative Neural Voice Fallback: Gemini 2.5 Flash TTS ("Aoede")
    const geminiKey = getGeminiKey();
    if (geminiKey) {
      const gRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `Speak in a smooth, warm, clear, informative tutor voice: ${spokenText}`,
                  },
                ],
              },
            ],
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: "Aoede" } },
              },
            },
          }),
          signal: AbortSignal.timeout(25_000),
        }
      );

      if (gRes.ok) {
        const gData = await gRes.json();
        const b64: string | undefined = gData?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (b64) {
          const pcm = Buffer.from(b64, "base64");
          const wav = buildWavFromPcm16(new Uint8Array(pcm));
          return new NextResponse(Buffer.from(wav), {
            status: 200,
            headers: {
              "Content-Type": "audio/wav",
              "X-TTS-Provider": "gemini-aoede",
              "Cache-Control": "no-store",
            },
          });
        }
      }
    }

    return NextResponse.json(
      { error: "Voice synthesis temporarily unavailable." },
      { status: 503 }
    );
  } catch {
    return NextResponse.json({ error: "TTS failed." }, { status: 500 });
  }
}
