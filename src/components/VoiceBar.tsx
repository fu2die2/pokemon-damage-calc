"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type SpeechRec = {
  lang: string;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function getRecognizer(): SpeechRec | null {
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRec;
    webkitSpeechRecognition?: new () => SpeechRec;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  return Ctor ? new Ctor() : null;
}

export function VoiceBar() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [status, setStatus] = useState("");

  async function run(command: string) {
    const trimmed = command.trim();
    if (!trimmed) return;
    setStatus("解析中…");
    const intentRes = await fetch("/api/voice", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: trimmed }),
    });
    const intent = await intentRes.json();

    if (intent.action === "preview") {
      const preview = await fetch("/api/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed, names: intent.opponents }),
      });
      if (!preview.ok) {
        const err = await preview.json();
        setStatus(err.error ?? "選出計算に失敗しました");
        return;
      }
      setStatus("選出プレ計算を実行しました");
      router.push("/");
      router.refresh();
      return;
    }

    if (intent.attacker && intent.defender && intent.move) {
      const calc = await fetch("/api/calc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attacker: intent.attacker,
          defender: intent.defender,
          move: intent.move,
          spread: intent.spread,
          item: intent.item,
        }),
      });
      const data = await calc.json();
      if (!calc.ok) {
        setStatus(data.error ?? "計算できませんでした");
        return;
      }
      setStatus(
        `${data.attacker}の${data.move} → ${data.defender}（${data.spread}） ${data.result.minPercent}〜${data.result.maxPercent}% ${data.result.ko}`,
      );
      router.push("/calc");
      return;
    }

    setStatus("例: 「カイリューのげきりんをドヒドイデに HB特化」");
  }

  function startVoice() {
    const rec = getRecognizer();
    if (!rec) {
      setStatus("このブラウザは音声入力非対応です。Chrome を使ってください。");
      return;
    }
    rec.lang = "ja-JP";
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const said = ev.results[0]?.[0]?.transcript ?? "";
      setText(said);
      void run(said);
    };
    rec.onend = () => setListening(false);
    setListening(true);
    setStatus("聞いています…");
    rec.start();
  }

  return (
    <div className="border-b border-slate-200 bg-white px-6 py-3">
      <div className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") void run(text);
          }}
          placeholder="音声または「カイリューのげきりんをドヒドイデに HB特化」"
          className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-sky-300"
        />
        <button
          type="button"
          onClick={startVoice}
          className={`rounded-lg px-3 py-2 text-sm ${listening ? "bg-rose-100 text-rose-800" : "bg-sky-50 text-sky-800 hover:bg-sky-100"}`}
        >
          {listening ? "録音中" : "音声入力"}
        </button>
        <button
          type="button"
          onClick={() => void run(text)}
          className="rounded-lg bg-slate-900 px-3 py-2 text-sm text-white"
        >
          実行
        </button>
      </div>
      {status ? <p className="mt-2 text-xs text-slate-500">{status}</p> : null}
    </div>
  );
}
