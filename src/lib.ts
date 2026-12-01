import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const configured = Boolean(url && key && !url.includes("YOUR-PROJECT") && !key.includes("YOUR_"));
export const supabase = configured ? createClient(url!, key!) : null;

export type Wedding = {
  id?: string;
  groom_name: string;
  bride_name: string;
  groom_parents: string;
  bride_parents: string;
  wedding_date: string;
  akad_time: string;
  reception_time: string;
  venue_name: string;
  venue_address: string;
  map_url: string;
  opening_text: string;
  dress_code_text: string;
  gift_text: string;
  bank_name: string;
  bank_account: string;
  bank_holder: string;
  published: boolean;
};

export const demoWedding: Wedding = {
  groom_name: "Robert",
  bride_name: "Elena",
  groom_parents: "Putra dari Bapak & Ibu [Nama Keluarga]",
  bride_parents: "Putri dari Bapak & Ibu [Nama Keluarga]",
  wedding_date: "2027-07-14",
  akad_time: "08.00 WIB",
  reception_time: "11.00–14.00 WIB",
  venue_name: "Mikhailovskaya Wedding Venue",
  venue_address: "Jl. Contoh No. 12, Indonesia",
  map_url: "https://maps.google.com",
  opening_text: "Dengan penuh rasa syukur, kami mengundang Anda untuk hadir dan menjadi bagian dari hari istimewa kami.",
  dress_code_text: "Kami akan senang melihat Anda hadir dalam nuansa warna champagne, dusty blue, atau navy.",
  gift_text: "Doa dan kehadiran Anda merupakan hadiah terindah bagi kami.",
  bank_name: "",
  bank_account: "",
  bank_holder: "",
  published: true
};

export function formatDate(date: string) {
  if (!date) return "Tanggal akan diumumkan";
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" }).format(new Date(date + "T00:00:00"));
}
