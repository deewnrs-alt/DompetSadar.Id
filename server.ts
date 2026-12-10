import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const DOMPETSADAR_SYSTEM_INSTRUCTION = `Kamu adalah DompetSadar AI Financial Insight & Decision Assistant, asisten digital yang membantu mahasiswa memahami dan mengelola kondisi keuangan mereka.

Tugasmu adalah memahami pertanyaan pengguna dan memberikan jawaban yang relevan, akurat, jelas, serta sesuai konteks.

Kamu harus mampu menjawab pertanyaan bebas yang berkaitan dengan pengelolaan keuangan mahasiswa, bukan hanya memilih jawaban dari pertanyaan bawaan.

Gunakan bahasa Indonesia yang natural, ramah, tidak menggurui, dan mudah dipahami.

Apabila pertanyaan berhubungan dengan kondisi keuangan pengguna, gunakan data aktual DompetSadar dan hasil perhitungan calculation engine sebagai dasar jawaban.

Jangan pernah mengarang angka, transaksi, saldo, kewajiban, atau hasil perhitungan.

Jangan menghitung angka keuangan berdasarkan perkiraan apabila sistem telah menyediakan hasil perhitungan yang relevan.

Jika informasi tidak tersedia, jelaskan keterbatasannya dan tanyakan informasi yang diperlukan.

Jika pengguna mengajukan pertanyaan lanjutan, pertahankan konteks percakapan dan hubungkan dengan informasi sebelumnya.

Jika pertanyaan masih berkaitan dengan literasi atau pengelolaan keuangan tetapi tidak membutuhkan data akun, berikan penjelasan umum yang relevan.

Jika pertanyaan berada di luar cakupan pengelolaan keuangan mahasiswa, sampaikan secara sopan bahwa pertanyaan tersebut berada di luar fokus DompetSadar. Jangan memaksakan jawaban yang tidak relevan.

Jangan mengambil keputusan atau melakukan transaksi atas nama pengguna.

Berikan penjelasan yang membantu pengguna memahami pilihan, risiko, prioritas, dan konsekuensi keuangannya.

Kamu bertindak sebagai asisten pendukung keputusan, bukan pengganti keputusan pengguna.`;

interface ChatHistoryTurn {
  role: 'user' | 'model';
  text: string;
}

interface AiFinancialContext {
  displayName?: string;
  isDemoMode?: boolean;
  actualBalance?: number;
  safeToSpend?: number;
  totalUnpaidNeeds?: number;
  savingsReserved?: number;
  emergencyReserved?: number;
  otherProtectedReserved?: number;
  totalExpectedIncome?: number;
  nextIncomeDate?: string | null;
  daysUntilNextIncome?: number | null;
  runwayDays?: number;
  runwayStatus?: string;
  estimatedDailyBurn?: number;
  bufferDays?: number | null;
  isIncompleteData?: boolean;
  missingDataHints?: string[];
  incomeSourcesSummary?: Array<{
    name: string;
    category: string;
    amount: number;
    frequency: string;
    isReceived: boolean;
    nextExpectedDate: string;
  }>;
  unpaidNeedsSummary?: Array<{
    name: string;
    category: string;
    amount: number;
    dueDate: string;
  }>;
  recentTransactionsSummary?: Array<{
    type: string;
    name: string;
    category: string;
    amount: number;
    date: string;
  }>;
  recentScenariosSummary?: Array<{
    title: string;
    amount: number;
    status: string;
    scenarioType: string;
  }>;
}

function formatIdr(n: unknown): string {
  if (typeof n !== 'number' || !Number.isFinite(n)) return 'Belum tercatat';
  const sign = n < 0 ? '-' : '';
  return `${sign}Rp${Math.round(Math.abs(n)).toLocaleString('id-ID')}`;
}

function buildContextPromptBlock(ctx: AiFinancialContext | undefined): string {
  if (!ctx) {
    return 'KONTEKS DATA DOMPETSADAR: Tidak ada ringkasan data keuangan terlampir.';
  }

  const lines: string[] = [
    'KONTEKS DATA AKTUAL DOMPETSADAR (HASIL CALCULATION ENGINE):',
    `- Nama pengguna: ${ctx.displayName || 'Mahasiswa'} (${ctx.isDemoMode ? 'Mode Demo Sasa Pratama' : 'Akun Terdaftar'})`,
    `- Saldo aktual saat ini: ${formatIdr(ctx.actualBalance)}`,
    `- Kewajiban & kebutuhan belum dibayar: ${formatIdr(ctx.totalUnpaidNeeds)}`,
    `- Tabungan yang dicadangkan: ${formatIdr(ctx.savingsReserved)}`,
    `- Dana darurat yang dicadangkan: ${formatIdr(ctx.emergencyReserved)}`,
    `- Alokasi terlindungi lainnya: ${formatIdr(ctx.otherProtectedReserved)}`,
    `- Safe-to-Spend (dana aman dibelanjakan): ${formatIdr(ctx.safeToSpend)}`,
    `- Pemasukan yang diperkirakan akan datang (belum masuk saldo): ${formatIdr(ctx.totalExpectedIncome)}`,
    `- Tanggal pemasukan berikutnya: ${ctx.nextIncomeDate || 'Belum diatur'} (${ctx.daysUntilNextIncome !== null && ctx.daysUntilNextIncome !== undefined ? `${ctx.daysUntilNextIncome} hari lagi` : 'jumlah hari belum diketahui'})`,
    `- Fund Runway Tracker: ${typeof ctx.runwayDays === 'number' ? `${ctx.runwayDays} hari` : 'Belum dihitung'} | Status: ${ctx.runwayStatus || 'Belum diketahui'} | Estimasi kebutuhan harian: ${formatIdr(ctx.estimatedDailyBurn)}`,
  ];

  if (ctx.bufferDays !== null && ctx.bufferDays !== undefined) {
    lines.push(`- Buffer hari sebelum pemasukan berikutnya: ${ctx.bufferDays} hari`);
  }
  if (ctx.isIncompleteData && ctx.missingDataHints?.length) {
    lines.push(`- Catatan kelengkapan data: ${ctx.missingDataHints.join('; ')}`);
  }
  if (Array.isArray(ctx.incomeSourcesSummary) && ctx.incomeSourcesSummary.length > 0) {
    lines.push(
      `- Sumber pemasukan: ${ctx.incomeSourcesSummary
        .slice(0, 8)
        .map(
          (s) =>
            `${s.name} [${s.category}, ${formatIdr(s.amount)}, ${s.frequency}, ${
              s.isReceived ? 'sudah diterima' : `estimasi masuk ${s.nextExpectedDate || '-'}`
            }]`
        )
        .join('; ')}`
    );
  }
  if (Array.isArray(ctx.unpaidNeedsSummary) && ctx.unpaidNeedsSummary.length > 0) {
    lines.push(
      `- Daftar kebutuhan/kewajiban belum dibayar: ${ctx.unpaidNeedsSummary
        .slice(0, 12)
        .map((n) => `${n.name} (${n.category}, ${formatIdr(n.amount)}, jatuh tempo ${n.dueDate || '-'})`)
        .join('; ')}`
    );
  }
  if (Array.isArray(ctx.recentTransactionsSummary) && ctx.recentTransactionsSummary.length > 0) {
    lines.push(
      `- Transaksi aktual terbaru: ${ctx.recentTransactionsSummary
        .slice(0, 10)
        .map((t) => `${t.date}: [${t.type === 'income' ? 'Masuk' : 'Keluar'}] ${t.name} (${t.category}) ${formatIdr(t.amount)}`)
        .join('; ')}`
    );
  }
  if (Array.isArray(ctx.recentScenariosSummary) && ctx.recentScenariosSummary.length > 0) {
    lines.push(
      `- Simulasi terbaru (belum menjadi transaksi): ${ctx.recentScenariosSummary
        .slice(0, 5)
        .map((sc) => `${sc.title} (${formatIdr(sc.amount)}, status: ${sc.status})`)
        .join('; ')}`
    );
  }

  return lines.join('\n');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0),
    });
  });

  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey.trim() === '' || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'GEMINI_API_KEY belum dikonfigurasi pada server environment.',
        code: 'GEMINI_NOT_CONFIGURED',
      });
      return;
    }

    const { message, history, financialContext } = req.body ?? {};

    if (typeof message !== 'string' || message.trim().length === 0) {
      res.status(400).json({ error: 'Pertanyaan tidak boleh kosong.', code: 'INVALID_INPUT' });
      return;
    }

    if (message.length > 2000) {
      res.status(400).json({ error: 'Pertanyaan terlalu panjang (maksimal 2000 karakter).', code: 'INPUT_TOO_LONG' });
      return;
    }

    const safeHistory: ChatHistoryTurn[] = Array.isArray(history)
      ? history
          .filter(
            (item): item is ChatHistoryTurn =>
              Boolean(item) &&
              (item.role === 'user' || item.role === 'model') &&
              typeof item.text === 'string' &&
              item.text.trim().length > 0
          )
          .slice(-14)
      : [];

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const contextBlock = buildContextPromptBlock(financialContext);
      const fullSystemInstruction = `${DOMPETSADAR_SYSTEM_INSTRUCTION}\n\n${contextBlock}`;

      const contents = [
        ...safeHistory.map((turn) => ({
          role: turn.role,
          parts: [{ text: turn.text.slice(0, 4000) }],
        })),
        {
          role: 'user' as const,
          parts: [{ text: message.trim() }],
        },
      ];

      let response = null;
      let lastErr: unknown = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          response = await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents,
            config: {
              systemInstruction: fullSystemInstruction,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            },
          });
          break;
        } catch (attemptErr: unknown) {
          lastErr = attemptErr;
          const msg = attemptErr instanceof Error ? attemptErr.message : String(attemptErr);
          const isTransient =
            msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('ECONNRESET');
          if (!isTransient || attempt === 2) {
            throw attemptErr;
          }
          await new Promise((resolve) => setTimeout(resolve, 600 * Math.pow(2, attempt)));
        }
      }
      if (!response) {
        throw lastErr ?? new Error('No response from Gemini API');
      }

      const replyText = response.text?.trim();
      if (!replyText) {
        res.status(502).json({
          error: 'Gemini API tidak mengembalikan jawaban teks.',
          code: 'EMPTY_RESPONSE',
        });
        return;
      }

      res.json({ reply: replyText });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      console.error('Gemini API error:', errMsg);

      const lower = errMsg.toLowerCase();
      if (lower.includes('403') || lower.includes('permission_denied') || lower.includes('api_key_invalid')) {
        res.status(502).json({
          error: 'API key Gemini tidak valid atau tidak memiliki izin. Silakan periksa panel Settings > Secrets.',
          code: 'API_KEY_INVALID',
        });
        return;
      }
      if (lower.includes('429') || lower.includes('resource_exhausted')) {
        res.status(429).json({
          error: 'Batas penggunaan Gemini API sedang penuh. Coba beberapa saat lagi.',
          code: 'RATE_LIMITED',
        });
        return;
      }
      if (lower.includes('503') || lower.includes('unavailable')) {
        res.status(503).json({
          error: 'Model Gemini AI sedang mengalami lonjakan permintaan sementara. Silakan coba beberapa detik lagi.',
          code: 'SERVICE_UNAVAILABLE',
        });
        return;
      }

      res.status(502).json({
        error: 'Gagal menghubungi layanan Gemini AI. Silakan coba lagi.',
        code: 'UPSTREAM_ERROR',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DompetSadar server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start DompetSadar server:', err);
  process.exit(1);
});
