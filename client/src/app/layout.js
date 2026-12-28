import { Poppins } from "next/font/google";

import "./globals.css";

import { AuthProvider } from "../context/AuthContext";
import { CartProvider } from "../context/CartContext";

import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const isDemo = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const metadata = {
  ...(isDemo ? { robots: { index: false, follow: false } } : {}),
  title: "Homemade by Amma",
  description:
    "Fresh homemade food for weddings, festivals, birthdays and family celebrations.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${poppins.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {isDemo && (
          <div className="bg-amber-100 px-4 py-3 text-center text-sm font-medium text-amber-950">
            Portfolio demo. Please use fictional details.
            Test payments only. Orders are not fulfilled.
          </div>
        )}
        <AuthProvider>
          <CartProvider>
            <Navbar />

            <main className="flex-1">
              {children}
            </main>

            <Footer />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}