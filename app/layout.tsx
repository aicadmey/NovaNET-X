import type { Metadata } from "next";
import "./globals.css";
import CursorGlow from "./components/CursorGlow";

export const metadata: Metadata = {
  title: "NovaNET-X — Supernova Remnant Evolution Simulator",
  description:
    "AI-based supernova remnant evolution simulator. Predict and visualize the life cycle of stellar death.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="relative">
        <CursorGlow />
        {children}
      </body>
    </html>
  );
}
