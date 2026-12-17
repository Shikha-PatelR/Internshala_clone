import React, { useEffect, useRef,useState } from 'react'
import logo1 from "../Assests/logo1.png";
import Link from 'next/link';
import { ChevronDown, ChevronUp, Menu, Search, X } from 'lucide-react';
import Footer from './Footer';
import { setUser, selectuser } from "@/Feature/Userslice";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch } from "@/store/store";
import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { auth, provider } from "@/firebase/firebase";
import { toast } from "react-toastify";
import { useLanguage, languages } from "@/i18n/LanguageContext";
import axios from "axios";

const getLanguageErrorMessage = (
  error: unknown,
  fallback: string,
  t: (message: string) => string,
) => {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.error;
    if (typeof message === "string") return t(message);
    return t(fallback);
  }
  return t(error instanceof Error ? error.message : fallback);
};

const Navbar=()=>{
  const [isprofiledropdown,setisprofiledropdown]=useState(false);
  const [isloggingin,setisloggingin]=useState(false);
  const [isMobileMenuOpen,setIsMobileMenuOpen]=useState(false);
  const [isFrenchVerificationOpen,setIsFrenchVerificationOpen]=useState(false);
  const [verificationCode,setVerificationCode]=useState("");
  const [isVerifyingFrench,setIsVerifyingFrench]=useState(false);
  const dispatch = useDispatch<AppDispatch>();
  const user = useSelector(selectuser);
  const { language, languageNames, t, setLanguage, requestFrenchCode, verifyFrenchCode } = useLanguage();
  const dropdownref=useRef<HTMLDivElement>(null);
  const handlelogin = async () => {
    try {
      setisloggingin(true);
      await signInWithPopup(auth, provider);
    } catch (error: unknown) {
      const errorCode =
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        typeof error.code === "string"
          ? error.code
          : undefined;
      const isInvalidApiKey =
        errorCode === "auth/invalid-api-key" ||
        errorCode?.startsWith("auth/api-key-not-valid") === true;

      if (
        errorCode === "auth/popup-closed-by-user" ||
        errorCode === "auth/cancelled-popup-request"
      ) {
        return;
      }

      console.error("Google sign-in failed:", {
        code: errorCode,
        message: error instanceof Error ? error.message : "Unknown error",
      });

      const errorMessages: Record<string, string> = {
        "auth/unauthorized-domain":
          "This site is not authorized for Google sign-in. Add its domain in Firebase Authentication settings.",
        "auth/configuration-not-found":
          "Firebase Authentication is not configured for this project. Enable Authentication in Firebase Console and verify this app uses that project's web configuration.",
        "auth/operation-not-allowed":
          "Google sign-in is disabled for this Firebase project.",
        "auth/invalid-api-key":
          "Firebase rejected the API key. Verify NEXT_PUBLIC_FIREBASE_API_KEY matches this Firebase project's Web API key and is allowed to use Firebase Authentication.",
        "auth/popup-blocked":
          "Your browser blocked the sign-in popup. Allow popups and try again.",
        "auth/network-request-failed":
          "A network error interrupted Google sign-in. Check your connection and try again.",
      };
      toast.error(
        t(
          (isInvalidApiKey && errorMessages["auth/invalid-api-key"]) ||
            (errorCode && errorMessages[errorCode]) ||
            `Google sign-in failed${errorCode ? ` (${errorCode})` : ""}. Please try again.`,
        )
      );
    } finally {
      setisloggingin(false);
    }
  };

  const handlelogout = async () => {
    try {
      await signOut(auth);
    } catch {
      toast.error(t("Could not sign out. Please try again."));
    }
  };
  const handleLanguageChange = async (nextLanguage: string) => {
    try {
      await setLanguage(nextLanguage as (typeof languages)[number]);
      if (nextLanguage === "fr") setIsFrenchVerificationOpen(true);
    } catch (error) {
      if (
        nextLanguage === "fr" &&
        axios.isAxiosError(error) &&
        !error.response
      ) {
        setIsFrenchVerificationOpen(true);
      }
      toast.error(
        getLanguageErrorMessage(
          error,
          "Could not change language. Please try again.",
          t,
        ),
      );
    }
  };
  const handleFrenchVerification = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(verificationCode)) {
      toast.error(t("Enter the 6-digit verification code"));
      return;
    }
    try {
      setIsVerifyingFrench(true);
      await verifyFrenchCode(verificationCode);
      setVerificationCode("");
      setIsFrenchVerificationOpen(false);
      toast.success(t("Language updated"));
    } catch (error) {
      toast.error(
        getLanguageErrorMessage(
          error,
          "Could not change language. Please try again.",
          t,
        ),
      );
    } finally {
      setIsVerifyingFrench(false);
    }
  };
  const handleResendFrenchCode = async () => {
    try {
      await requestFrenchCode();
      toast.success(t("A new verification code was sent."));
    } catch (error) {
      toast.error(
        getLanguageErrorMessage(
          error,
          "Could not change language. Please try again.",
          t,
        ),
      );
    }
  };
  useEffect(()=>{
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      dispatch(
        setUser(
          firebaseUser
            ? {
                name: firebaseUser.displayName || "Google User",
                email: firebaseUser.email || "",
                photo:
                  firebaseUser.photoURL ||
                  "https://ui-avatars.com/api/?name=Google+User",
              }
            : null
        )
      );
    });

    const handleclickoutside = (event:any)=>{
      if(dropdownref.current && !dropdownref.current.contains(event.target)){
        setisprofiledropdown(false)
      }
    }
    document.addEventListener('mousedown',handleclickoutside)
    return()=>{
      unsubscribe();
      document.removeEventListener('mousedown',handleclickoutside);
    };
  },[dispatch])
return (
  <nav className="bg-white shadow-md">
    <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
    <div className="flex min-h-16 items-center justify-between gap-2">
        {/* logo */}
      <div className="shrink-0">
        <a href="/" className="text-xl font-bold text-blue-600">
        <img src="/logo1.png" alt="InternArea" className="h-12 w-auto sm:h-14" />
          </a>
        </div>
        {/*Navigation link*/}
      <div className="hidden items-center gap-8 lg:flex">
        <Link className="text-gray-700 hover:text-blue-600" href={"/internship"}>
          {t("Internships")}
        </Link>
        <Link className="text-gray-700 hover:text-blue-600" href={"/job"}>
          {t("Jobs")}
        </Link>
        <Link className="text-gray-700 hover:text-blue-600" href={"/resumebuilder"}>
          Resume Builder
        </Link>
      </div>
      <div className="hidden items-center rounded-full bg-gray-100 px-4 py-2 xl:flex">
        <Search size={16} className="shrink-0 text-gray-900" />
        <input
          type="text"
          placeholder={t("Search opportunities...")}
          className="ml-2 w-48 bg-transparent text-sm focus:outline-none"
        />
        </div>
      {/* Auth Buttons*/}
    <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <label className="sr-only" htmlFor="language-select">{t("Select language")}</label>
        <select
          id="language-select"
          aria-label={t("Select language")}
          value={language}
          onChange={(event) => void handleLanguageChange(event.target.value)}
        className="max-w-24 rounded-md border border-gray-300 bg-white px-1.5 py-2 text-xs text-gray-700 sm:max-w-32 sm:px-2 sm:text-sm"
        >
          {languages.map((option) => (
            <option key={option} value={option}>{languageNames[option]}</option>
          ))}
        </select>
      <div className="hidden items-center gap-2 lg:flex">
        {user ? (
          <div className="relative" ref={dropdownref}>
            <button
              aria-expanded={isprofiledropdown}
              aria-label={t("View Profile")}
              className="flex items-center gap-2 rounded-lg border border-gray-400 px-3 py-2"
              onClick={() => setisprofiledropdown(!isprofiledropdown)}
            >
              <img src={user.photo} alt="" className="h-8 w-8 rounded-full border" />
              {isprofiledropdown ? <ChevronUp size={16} color="black" /> : <ChevronDown size={16} color="black" />}
            </button>

            {isprofiledropdown && (
              <div className="absolute right-0 z-50 mt-2 w-56 rounded-lg border bg-white py-2 shadow-lg">
                <div className="border-b px-4 py-2">
                  <p className="truncate text-sm font-semibold text-black">{user.name}</p>
                  <p className="truncate text-xs text-gray-700">{user.email}</p>
                </div>
                <Link
                  href="/profile"
                  onClick={() => setisprofiledropdown(false)}
                  className="block w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                >
                  {t("View Profile")}
                </Link>
                <button
                  className="w-full px-4 py-2 text-left font-medium text-black hover:bg-gray-100"
                  onClick={handlelogout}
                >
                  {t("Logout")}
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            <button onClick={handlelogin} className="whitespace-nowrap rounded-lg px-3 py-2 font-medium text-gray-700 hover:bg-gray-100">
              {t("Continue with google")}
            </button>
            <Link href="/" className="whitespace-nowrap rounded-lg px-3 py-2 font-medium text-gray-700 hover:bg-gray-100">
              {t("Register")}
            </Link>
            <Link href="/adminlogin" className="whitespace-nowrap rounded-lg px-3 py-2 font-medium text-gray-700 hover:bg-gray-100">
              {t("ADMIN")}
            </Link>
          </>
        )}
      </div>
      <button
        type="button"
        className="rounded-md p-2 text-gray-700 hover:bg-gray-100 lg:hidden"
        aria-label={isMobileMenuOpen ? t("Close navigation menu") : t("Open navigation menu")}
        aria-expanded={isMobileMenuOpen}
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
      >
        {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
      </button>
    </div>
    </div>
    {isMobileMenuOpen && (
      <div className="border-t border-gray-200 py-3 lg:hidden">
        <div className="flex flex-col gap-1">
          <Link href="/internship" onClick={() => setIsMobileMenuOpen(false)} className="rounded-md px-3 py-2 text-gray-700 hover:bg-gray-100">
            {t("Internships")}
          </Link>
          <Link href="/job" onClick={() => setIsMobileMenuOpen(false)} className="rounded-md px-3 py-2 text-gray-700 hover:bg-gray-100">
            {t("Jobs")}
          </Link>
          <Link href="/resumebuilder" onClick={() => setIsMobileMenuOpen(false)} className="rounded-md px-3 py-2 text-gray-700 hover:bg-gray-100">
            Resume Builder
          </Link>
          <label className="flex items-center gap-2 rounded-md bg-gray-100 px-3 py-2">
            <Search size={16} className="shrink-0 text-gray-600" />
            <input
              type="search"
              placeholder={t("Search opportunities...")}
              className="min-w-0 flex-1 bg-transparent text-sm text-gray-900 outline-none"
            />
          </label>
          {user ? (
            <>
              <Link href="/profile" onClick={() => setIsMobileMenuOpen(false)} className="rounded-md px-3 py-2 text-gray-700 hover:bg-gray-100">
                {t("View Profile")}
              </Link>
              <button
                className="rounded-md px-3 py-2 text-left text-gray-700 hover:bg-gray-100"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  void handlelogout();
                }}
              >
                {t("Logout")}
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  void handlelogin();
                }}
                disabled={isloggingin}
                className="rounded-md px-3 py-2 text-left text-gray-700 hover:bg-gray-100 disabled:opacity-60"
              >
                {t("Continue with google")}
              </button>
              <Link href="/" onClick={() => setIsMobileMenuOpen(false)} className="rounded-md px-3 py-2 text-gray-700 hover:bg-gray-100">
                {t("Register")}
              </Link>
              <Link href="/adminlogin" onClick={() => setIsMobileMenuOpen(false)} className="rounded-md px-3 py-2 text-gray-700 hover:bg-gray-100">
                {t("ADMIN")}
              </Link>
            </>
          )}
        </div>
      </div>
    )}
    </div>
    {isFrenchVerificationOpen && (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 px-4">
        <form
          onSubmit={handleFrenchVerification}
          className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
        >
          <h2 className="text-xl font-semibold text-gray-900">{t("Verify your email")}</h2>
          <p className="mt-2 text-sm text-gray-600">
            {t("We sent a 6-digit code to your registered email address.")}
          </p>
          <label htmlFor="language-otp" className="mt-5 block text-sm font-medium text-gray-700">
            {t("Verification code")}
          </label>
          <input
            id="language-otp"
            autoComplete="one-time-code"
            inputMode="numeric"
            maxLength={6}
            pattern="[0-9]{6}"
            required
            value={verificationCode}
            onChange={(event) => setVerificationCode(event.target.value.replace(/\D/g, ""))}
            className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900"
          />
          <div className="mt-6 flex flex-wrap justify-between gap-3">
            <button type="button" onClick={() => void handleResendFrenchCode()} className="text-sm text-blue-700 hover:underline">
              {t("Send a new code")}
            </button>
            <div className="flex gap-2">
              <button type="button" onClick={() => setIsFrenchVerificationOpen(false)} className="rounded-md border px-4 py-2 text-sm text-gray-700">
                {t("Cancel")}
              </button>
              <button type="submit" disabled={isVerifyingFrench} className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
                {isVerifyingFrench ? "…" : t("Verify")}
              </button>
            </div>
          </div>
        </form>
      </div>
    )}
  </nav>
  
  );

}

export default Navbar;