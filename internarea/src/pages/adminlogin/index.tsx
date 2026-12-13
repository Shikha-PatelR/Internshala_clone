import axios from "axios";
import { User, Lock } from "lucide-react";
import { useRouter } from "next/router";
import React, { useState } from "react";
import { toast } from "react-toastify";
import { useLanguage } from "@/i18n/LanguageContext";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  (process.env.NODE_ENV === "development"
    ? "http://localhost:5000/api"
    : "https://internshala-backend-bsbx.onrender.com/api");

const index = () => {
  const { t } = useLanguage();
  const [formadata, setformadata] = useState({
    username: "admin",
    password: "admin",
  });
  const router = useRouter();
  const [isloading, setisloading] = useState(false);
  const handlechange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setformadata((prev) => ({
      ...prev,
      [name]: value,
    }));
  };
  const handlesubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formadata.username || !formadata.password) {
      toast.error(t("Please fill in all detials"));
      return;
    }
    try {
      setisloading(true);
      await axios.post(`${API_BASE_URL}/admin/adminlogin`, formadata);
      toast.success(t("Logged in successfully"));
      router.push("/adminpanel");
    } catch (error) {
      const status = axios.isAxiosError(error) ? error.response?.status : undefined;
      if (status === 401) {
        toast.error(t("Invalid username or password"));
      } else if (status === 400) {
        toast.error(t("Enter a valid username and password"));
      } else if (status === 503) {
        toast.error(t("Admin login is not configured on the server"));
      } else if (status) {
        toast.error(`${t("Admin login failed (HTTP ")}${status})`);
      } else {
        toast.error(t("Unable to reach the admin login server"));
      }
    } finally {
      setisloading(false);
    }
  };
  return (
    <div className="flex min-h-screen flex-col justify-center bg-gray-50 px-3 py-8 sm:px-6 sm:py-12 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <h2 className="text-center text-2xl font-extrabold text-gray-900 sm:text-3xl">
          {t("Admin Login")}
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600">
          {t("Access the admin dashboard to manage internships and applications")}
        </p>
      </div>
      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white px-4 py-6 shadow sm:rounded-lg sm:px-10 sm:py-8">
          <form className="space-y-6" onSubmit={handlesubmit}>
            <div>
              <label
                htmlFor="username"
                className="block text-sm font-medium text-gray-700"
              >
                {t("Username")}
              </label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <User className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  value={formadata.username}
                  onChange={handlechange}
                  className="block w-full text-black pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  placeholder={t("Enter your username")}
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-gray-700"
              >
                {t("Password")}
              </label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  value={formadata.password}
                  onChange={handlechange}
                  className="block w-full text-black pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  placeholder={t("Enter your password")}
                />
              </div>
            </div>
            <div>
              <button
                type="submit"
                disabled={isloading}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isloading ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white mr-2"></div>
                    {t("Signing in...")}
                  </div>
                ) : (
                  ` ${t("Sign in")}`
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default index;