import React from 'react';
import { DompetMascot } from './DompetMascot';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || 'Terjadi kesalahan pada aplikasi.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.error === 'string') {
        if (parsed.error.toLowerCase().includes('permission')) {
          readable =
            'Akses ke Cloud Firestore ditolak oleh aturan keamanan atau sesi login belum aktif. Coba masuk kembali.';
        } else {
          readable = parsed.error;
        }
      }
    } catch {
      // keep original message
    }
    return { hasError: true, errorMessage: readable };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-3xl border border-[#E5DFF2] p-8 text-center shadow-sm">
            <div className="flex justify-center">
              <DompetMascot mood="warning" size={110} showCoins={false} />
            </div>
            <h2 className="mt-4 text-xl font-bold text-[#302B3A]">Ada Kendala Koneksi atau Data</h2>
            <p className="mt-2 text-sm text-[#777384] leading-relaxed">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-6 py-3 rounded-full bg-[#B9A2E8] hover:bg-[#A68CE0] text-[#302B3A] font-bold text-sm transition-colors"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
