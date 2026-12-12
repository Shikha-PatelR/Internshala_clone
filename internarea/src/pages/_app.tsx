import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import "@/styles/globals.css";
import "react-toastify/dist/ReactToastify.css";
import type { AppProps } from "next/app";
import { Provider } from "react-redux";
import { ToastContainer } from "react-toastify";
import { store } from "@/store/store";
import { LanguageProvider } from "@/i18n/LanguageContext";

export default function App({ Component, pageProps }: AppProps) {
  return (
    <Provider store={store}>
      <LanguageProvider>
        <Navbar />
        <Component {...pageProps} />
        <Footer />
        <ToastContainer position="top-right" />
      </LanguageProvider>
    </Provider>
  );
}
