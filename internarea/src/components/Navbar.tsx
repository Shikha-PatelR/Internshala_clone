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


const Navbar=()=>{
  const [isprofiledropdown,setisprofiledropdown]=useState(false);
  const [isloggingin,setisloggingin]=useState(false);
  const dispatch = useDispatch<AppDispatch>();
  const user = useSelector(selectuser);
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
        "auth/operation-not-allowed":
          "Google sign-in is disabled for this Firebase project.",
        "auth/invalid-api-key":
          "Firebase configuration is missing or invalid for this deployment.",
        "auth/popup-blocked":
          "Your browser blocked the sign-in popup. Allow popups and try again.",
        "auth/network-request-failed":
          "A network error interrupted Google sign-in. Check your connection and try again.",
      };
      toast.error(
        (errorCode && errorMessages[errorCode]) ||
          `Google sign-in failed${errorCode ? ` (${errorCode})` : ""}. Please try again.`
      );
    } finally {
      setisloggingin(false);
    }
  };

  const handlelogout = async () => {
    try {
      await signOut(auth);
    } catch {
      toast.error("Could not sign out. Please try again.");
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
            <span>Internships</span>
            </Link>
          </button>
           <button className="flex items-center space-x-1 text-gray-700 hover:text-shadow-blue-600">
            <Link href={"/job"}>
            <span>Jobs</span>
            </Link>
          </button>
          <div className="flex items-center bg-gray-100 rounded-full px-4 py-2">
            <Search size={16} className="text-gray-900" />
            <input type="text" placeholder="Sear opportunities..."
            className="ml-2 bg-transparent focus:outline-none text-sm w-48"/>
          </div>
        </div>
      {/* Auth Buttons*/}
      <div className="flex items-center space-x-4">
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
                View Profile
              </Link>
               <button className="flex-right w-full px-4 py-2 text-black font-medium hover:bg-gray-100"
                onClick={handlelogout}>Logout</button>
              </div>
          )}
          
          </div>):(
            <>
            <button onClick={handlelogin} className="px-4 py-2 text-gray-700 font-medium border-black rounded-lg"><span>Continue with google</span></button>
            <button className="px-4 py-2 text-gray-700 font-medium border-black rounded-lg">
              {" "}
              <Link href={"/"}>Register</Link>
            </button>
            <a className="px-4 py-2 text-gray-700 font-medium border-black rounded-lg" href ="/adminlogin">ADMIN</a>
            </>)}
      </div>
    </div>
    </div>
  </nav>
  
  );

}

export default Navbar;