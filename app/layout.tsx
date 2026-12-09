import type { Metadata } from "next"
import { Nunito, Share_Tech_Mono } from "next/font/google"
import "./globals.css"

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
})

const shareTechMono = Share_Tech_Mono({
  variable: "--font-share-tech-mono",
  subsets: ["latin"],
  weight: "400",
})

export const metadata: Metadata = {
  title: "Haze background maker",
  description: "Turn a flower photo into a dreamy, grainy background.",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${nunito.variable} ${shareTechMono.variable}`}>
      <body>{children}</body>
    </html>
  )
}
