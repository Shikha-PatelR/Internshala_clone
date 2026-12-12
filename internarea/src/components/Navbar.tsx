import React, { useEffect, useRef,useState } from 'react'
import logo1 from "../Assests/logo1.png";
import Link from 'next/link';
import { ChevronDown, ChevronUp, Search } from 'lucide-react';
import { Shrink } from 'lucide-react';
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
    <div className="max-w-7x1 mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex justify-between h-16 items-center">
        {/* logo */}
        <div className="flex-Shrink-0">
          <a href="/" className="text-sl font-bold text-blue-600">
          <img src = {"/logo1.png"} alt="" className="h-16" />
        
          </a>
        </div>
        {/*Navigation link*/}
        <div className="hidden md:flex tems-center space-x-8">
          <button className="flex items-center space-x-1 text-gray-700 hover:text-shadow-blue-600">
            <Link href={"/internship"}>
            <span>{t("Internships")}</span>
            </Link>
          </button>
           <button className="flex items-center space-x-1 text-gray-700 hover:text-shadow-blue-600">
            <Link href={"/job"}>
            <span>{t("Jobs")}</span>
            </Link>
          </button>
          <div className="flex items-center bg-gray-100 rounded-full px-4 py-2">
            <Search size={16} className="text-gray-900" />
            <input type="text" placeholder={t("Search opportunities...")}
            className="ml-2 bg-transparent focus:outline-none text-sm w-48"/>
          </div>
        </div>
      {/* Auth Buttons*/}
      <div className="flex items-center space-x-4">
        <label className="sr-only" htmlFor="language-select">{t("Select language")}</label>
        <select
          id="language-select"
          aria-label={t("Select language")}
          value={language}
          onChange={(event) => void handleLanguageChange(event.target.value)}
          className="max-w-32 rounded-md border border-gray-300 bg-white px-2 py-2 text-sm text-gray-700"
        >
          {languages.map((option) => (
            <option key={option} value={option}>{languageNames[option]}</option>
          ))}
        </select>
        {user?(
          <div className="relative" ref={dropdownref}>
          <button className="flex items-center space-x-2 px-4 py-2 border border-gray-400 rounded-lg " onClick={()=> setisprofiledropdown(!isprofiledropdown)}>
            <img src={user.photo} alt="" className=" w-8 h-8 rounded-full border" />
            {isprofiledropdown ? <ChevronUp size={16} color="black"/> : <ChevronDown size={16} color="black"/>}
          </button>
         
          {isprofiledropdown &&(
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg py-2 z-50 border">
              <div className="px-4 py-2 border-b">
              <p className="text-sm font-semibold text-black">{user.name}</p>
              <p className="text-sx text-gray-700">{user.email}</p>
              </div>
              <Link
                href="/profile"
                onClick={() => setisprofiledropdown(false)}
                className="block w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
              >
                {t("View Profile")}
              </Link>
               <button className="flex-right w-full px-4 py-2 text-black font-medium hover:bg-gray-100"
                onClick={handlelogout}>{t("Logout")}</button>
              </div>
          )}
          
          </div>):(
            <>
            <button onClick={handlelogin} className="px-4 py-2 text-gray-700 font-medium border-black rounded-lg">            <span>{t("Continue with google")}</span></button>
            <button className="px-4 py-2 text-gray-700 font-medium border-black rounded-lg">
              {" "}
              <Link href={"/"}>{t("Register")}</Link>
            </button>
            <a className="px-4 py-2 text-gray-700 font-medium border-black rounded-lg" href ="/adminlogin">{t("ADMIN")}</a>
            </>)}
      </div>
    </div>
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