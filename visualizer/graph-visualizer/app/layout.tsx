// src/app/layout.jsx
import { Inter } from "next/font/google";
import "./globals.css";
import 'reactflow/dist/style.css'; // <-- ADD THIS LINE

const inter = Inter({ subsets: ["latin"] });

export const metadata = {
  title: "Function Graph App", // Customize title
  description: "Visualize function execution plans",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={inter.className}>{children}</body>
    </html>
  );
}