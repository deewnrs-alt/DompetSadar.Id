import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, PlusCircle, RefreshCw, Send, Sparkles } from 'lucide-react';
import { DompetMascot } from '../components/DompetMascot';
import { sendAiChatMessage } from '../services/aiService';
import type {
  ChatMessage,
  FinancialSnapshot,
  FinancialState,
  FundRunwayProjection,
} from '../types/finance';
import { formatRupiah, generateId } from '../utils/formatters';

interface InsightPageProps {
  state: FinancialState;
  snapshot: FinancialSnapshot;
  runway: FundRunwayProjection;
  isDemoMode: boolean;
}

const STARTER_PROMPTS = [
  'Apakah uang saya cukup sampai pemasukan berikutnya?',
  'Mengapa Safe-to-Spend saya bernilai seperti ini?',
  'Apa perbedaan tabungan dan dana darurat?',
  'Apa yang harus aku prioritaskan bulan ini?',
  'Bagaimana cara membagi uang beasiswa untuk enam bulan?',
  'Bagaimana jika pemasukan berikutnya terlambat dua minggu?',
];

export const InsightPage: React.FC<InsightPageProps> = ({
  state,
  snapshot,
  runway,
  isDemoMode,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendQuestion = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    setLastFailedPrompt(null);
    const userMsg: ChatMessage = {
      id: generateId('msg'),
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };

    const historyBeforeSend = [...messages];
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const { reply } = await sendAiChatMessage({
        message: trimmed,
        history: historyBeforeSend,
        state,
        snapshot,
        runway,
        isDemoMode,
      });

      const modelMsg: ChatMessage = {
        id: generateId('msg'),
        role: 'model',
        text: reply,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, modelMsg]);
    } catch (err) {
      const errText =
        err instanceof Error
          ? err.message
          : 'Layanan DompetSadar AI sementara tidak dapat diakses.';
      setLastFailedPrompt(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: generateId('msg'),
          role: 'model',
          text: `${errText} Silakan coba lagi atau periksa konfigurasi GEMINI_API_KEY di Settings > Secrets.`,
          timestamp: new Date().toISOString(),
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  const handleNewChat = () => {
    setMessages([]);
    setLastFailedPrompt(null);
    setInput('');
  };

  return (
    <div className="space-y-5 animate-fade-slide-up">
      {/* Header & Live Calculation Context Strip */}
      <section className="rounded-[2rem] bg-gradient-to-r from-[#F4EEFC] via-[#E9F8F1] to-[#FEF8E2] border border-[#E5DFF2] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <DompetMascot mood={loading ? 'thinking' : 'happy'} size={74} showCoins={false} />
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#302B3A]">
                AI Financial Insight &amp; Decision Assistant
              </h1>
              <p className="text-sm text-[#5A5568] mt-0.5">
                Tanyakan apa saja soal keuangan mahasiswa dengan bahasa natural. Jawaban didasarkan
                pada hasil perhitungan aktual DompetSadar.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-[#D8C8F4] hover:bg-[#F4EEFC] text-xs font-extrabold text-[#5C4591] shrink-0 self-start sm:self-center"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Percakapan Baru</span>
          </button>
        </div>

        <div className="mt-4 pt-3 border-t border-[#302B3A]/10 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs font-bold text-[#5A5568] tabular-nums">
          <span>Saldo: {formatRupiah(snapshot.actualBalance)}</span>
          <span>·</span>
          <span>Safe-to-Spend: {formatRupiah(snapshot.safeToSpend)}</span>
          <span>·</span>
          <span>Kewajiban: {formatRupiah(snapshot.totalUnpaidNeeds)}</span>
          <span>·</span>
          <span>
            Runway: {runway.runwayDays} hari ({runway.status})
          </span>
        </div>
      </section>

      {/* Chat Workspace */}
      <section className="rounded-[2rem] bg-white border border-[#E5DFF2] shadow-xs flex flex-col min-h-[480px] max-h-[68vh]">
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          {messages.length === 0 ? (
            <div className="py-4 space-y-5">
              <div className="text-center max-w-lg mx-auto space-y-2">
                <div className="flex justify-center">
                  <DompetMascot mood="waving" size={90} showCoins />
                </div>
                <h2 className="font-display text-xl font-bold text-[#302B3A]">
                  Hai {state.account.displayName}! Mau diskusi keputusan keuangan apa hari ini?
                </h2>
                <p className="text-xs sm:text-sm text-[#777384]">
                  Kamu bisa ketik pertanyaan bebasmu sendiri di bawah, atau pilih salah satu saran
                  pertanyaan cepat berikut untuk memulai:
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-2xl mx-auto">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendQuestion(prompt)}
                    className="text-left px-4 py-3 rounded-2xl bg-[#FAF9F6] hover:bg-[#F4EEFC] border border-[#E5DFF2] text-xs sm:text-sm font-bold text-[#302B3A] transition-colors flex items-start gap-2"
                  >
                    <Sparkles className="w-4 h-4 text-[#5C4591] shrink-0 mt-0.5" />
                    <span>{prompt}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="w-9 h-9 rounded-2xl bg-[#F4EEFC] border border-[#D8C8F4] flex items-center justify-center shrink-0">
                      <DompetMascot mood={msg.error ? 'warning' : 'happy'} size={32} showCoins={false} />
                    </div>
                  )}

                  <div
                    className={`max-w-[85%] sm:max-w-[75%] rounded-3xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? 'bg-[#B9A2E8] text-[#302B3A] font-semibold rounded-br-md'
                        : msg.error
                        ? 'bg-[#FDECEC] border border-[#ED9D9D] text-[#8F2929] font-semibold rounded-bl-md'
                        : 'bg-[#FAF9F6] border border-[#E5DFF2] text-[#302B3A] rounded-bl-md'
                    }`}
                  >
                    {msg.error && (
                      <div className="flex items-center gap-1.5 font-extrabold mb-1 text-xs">
                        <AlertCircle className="w-4 h-4" />
                        <span>Gagal Terhubung ke Gemini AI</span>
                      </div>
                    )}
                    {msg.text}
                  </div>
                </div>
              );
            })
          )}

          {loading && (
            <div className="flex items-end gap-2.5 justify-start">
              <div className="w-9 h-9 rounded-2xl bg-[#F4EEFC] border border-[#D8C8F4] flex items-center justify-center shrink-0">
                <DompetMascot mood="thinking" size={32} showCoins={false} />
              </div>
              <div className="rounded-3xl rounded-bl-md bg-[#FAF9F6] border border-[#E5DFF2] px-4 py-3 text-xs font-bold text-[#5C4591]">
                DompetSadar AI sedang menganalisis data keuanganmu...
              </div>
            </div>
          )}

          {lastFailedPrompt && !loading && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => void sendQuestion(lastFailedPrompt)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FDECEC] hover:bg-[#FADADA] border border-[#ED9D9D] text-xs font-extrabold text-[#8F2929]"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Coba Kirim Ulang</span>
              </button>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          className="p-4 border-t border-[#EDE8F5] bg-[#FAF9F6] rounded-b-[2rem] flex items-center gap-2.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ketik pertanyaan keuanganmu di sini..."
            maxLength={1500}
            disabled={loading}
            className="flex-1 px-4 py-3 rounded-full bg-white border border-[#DCD5EA] focus:outline-none focus:border-[#B9A2E8] text-sm font-semibold"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#302B3A] hover:bg-[#463F54] text-white text-sm font-extrabold disabled:opacity-50 transition-colors shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Kirim</span>
          </button>
        </form>
      </section>
    </div>
  );
};
