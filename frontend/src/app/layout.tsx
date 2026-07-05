import type { Metadata } from "next";
import { Be_Vietnam_Pro, JetBrains_Mono } from "next/font/google";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "sonner";
import { AuthProvider } from "@/contexts/AuthContext";
import { Providers } from "./providers";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-sans",
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

const metadataBase = new URL(
  process.env.NEXT_PUBLIC_BASE_URL || "https://edutranscript.vn",
);

export const metadata: Metadata = {
  metadataBase,
  title: {
    default: "EduTranscript - Hệ thống quản lý học bạ & bảng điểm",
    template: "%s | EduTranscript",
  },
  description:
    "Hệ thống quản lý bảng điểm và học bạ điện tử trường học — quản lý lớp, phân công giáo viên, theo dõi kết quả học tập.",
  icons: {
    icon: "/image_logo.svg",
    shortcut: "/image_logo.svg",
    apple: "/image_logo.svg",
  },
  openGraph: {
    type: "website",
    locale: "vi_VN",
    siteName: "EduTranscript",
    title: "EduTranscript - Hệ thống quản lý học bạ & bảng điểm",
    description: "Hệ thống quản lý bảng điểm và học bạ điện tử trường học",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "EduTranscript",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "EduTranscript - Hệ thống quản lý học bạ & bảng điểm",
    description: "Hệ thống quản lý bảng điểm và học bạ điện tử trường học",
    images: ["/og-image.png"],
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${beVietnamPro.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <a href="#main-content" className="skip-link">
          Chuyển đến nội dung chính
        </a>
        <Providers>
          <AuthProvider>
            <TooltipProvider>
              <div id="main-content">{children}</div>
            </TooltipProvider>
          </AuthProvider>
        </Providers>
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
