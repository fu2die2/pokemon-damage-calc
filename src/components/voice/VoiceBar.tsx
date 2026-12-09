"use client";

import type { CalcFill } from "@/components/calc/CalcScreen";
import { useRouter } from "next/navigation";
import { useState } from "react";

const CALC_FILL_KEY = "calc-fill";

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

    if (intent.attacker && intent.defender && intent.move && intent.fill) {
      const fill = intent.fill as CalcFill;
      sessionStorage.setItem(CALC_FILL_KEY, JSON.stringify(fill));
      window.dispatchEvent(new CustomEvent<CalcFill>("calc-fill", { detail: fill }));
      setStatus(`${fill.attacker}の${fill.move}を${fill.defender}に入れました`);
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
    <div className="px-4 pb-3 sm:px-6">
      <div className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") void run(text);
          }}
          placeholder="音声または「カイリューのげきりんをドヒドイデに HB特化」"
          className="flex-1 rounded-full border border-[#9a45c8]/50 bg-[#100d16] px-4 py-2 text-sm text-[#f6f2fb] outline-none focus:border-[#e24b9a]"
        />
        <button
          type="button"
          onClick={startVoice}
          className={`rounded-full border px-3.5 py-2 text-sm font-medium ${listening ? "border-[#e24b9a] bg-[#e24b9a]/20 text-[#ffd0e8]" : "border-[#9a45c8]/50 bg-[#1c1428] text-[#e7d7f5] hover:border-[#e24b9a]"}`}
        >
          {listening ? "録音中" : "音声入力"}
        </button>
        <button
          type="button"
          onClick={() => void run(text)}
          className="rounded-full bg-[#9a45c8] px-4 py-2 text-sm font-medium text-white shadow-[0_0_16px_rgba(226,75,154,0.45)]"
        >
          実行
        </button>
      </div>
      {status ? <p className="mt-2 px-1 text-xs text-slate-500">{status}</p> : null}
    </div>
  );
}
