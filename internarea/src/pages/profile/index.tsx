import { selectuser } from "@/Feature/Userslice";
import axios from "axios";
import { ExternalLink, Mail, User } from "lucide-react";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useLanguage } from "@/i18n/LanguageContext";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  (process.env.NODE_ENV === "development"
    ? "http://localhost:5000/api"
    : "https://internshala-backend-bsbx.onrender.com/api");

interface Application {
  user?: { name?: string; email?: string } | null;
  status?: string;
}

const index = () => {
  const user = useSelector(selectuser);
  const {
    t,
    languageNames,
    language,
    languageHistory,
    languageHistoryError,
  } = useLanguage();
  const [applications, setApplications] = useState<Application[]>([]);
  const [isLoadingApplications, setIsLoadingApplications] = useState(true);
  const [applicationLoadError, setApplicationLoadError] = useState(false);

  useEffect(() => {
    const fetchApplications = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/application`);
        const records = Array.isArray(response.data)
          ? response.data
          : response.data?.applications ?? response.data?.data;

        if (!Array.isArray(records)) {
          throw new Error("The applications API returned an unexpected response.");
        }
        setApplications(records);
      } catch (error) {
        console.error("Failed to load profile application activity:", error);
        setApplicationLoadError(true);
      } finally {
        setIsLoadingApplications(false);
      }
    };

    fetchApplications();
  }, []);

  const userApplications = applications.filter((application) => {
    const applicationEmail = application.user?.email?.trim().toLowerCase();
    const userEmail = user?.email?.trim().toLowerCase();
    if (applicationEmail && userEmail) {
      return applicationEmail === userEmail;
    }

    const applicationName = application.user?.name?.trim().toLowerCase();
    const userName = user?.name?.trim().toLowerCase();
    return Boolean(applicationName && userName && applicationName === userName);
  });
  const acceptedApplications = userApplications.filter((application) =>
    ["accepted", "approved"].includes(application.status?.toLowerCase() || ""),
  ).length;
  const activeApplications = userApplications.filter(
    (application) =>
      !["accepted", "approved", "rejected"].includes(
        application.status?.toLowerCase() || "",
      ),
  ).length;

  return (
    <main className="min-h-screen bg-slate-50 px-3 py-6 sm:px-6 sm:py-10 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">
            {t("Account")}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-gray-900 sm:text-3xl">{t("My Profile")}</h1>
          <p className="mt-2 text-gray-600">
            {t("Review your account details and application activity.")}
          </p>
        </div>

        <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-200">
          <div className="relative h-36 bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-500">
            <div className="absolute right-6 top-5 rounded-full bg-white/15 px-3 py-1 text-sm font-medium text-white">
              {t("Profile overview")}
            </div>
          </div>

          <div className="px-4 pb-6 sm:px-8 sm:pb-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
              <div className="-mt-12 flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-gray-100 shadow-md">
                {user?.photo ? (
                  <img
                    src={user.photo}
                    alt={user.name || "Profile"}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-11 w-11 text-gray-400" />
                )}
              </div>

              <div className="min-w-0 flex-1 sm:pb-1">
                <h2 className="break-words text-xl font-bold text-gray-900 sm:text-2xl">
                  {user?.name || "Your Profile"}
                </h2>
                <div className="mt-2 flex items-center gap-2 text-gray-600">
                  <Mail className="h-4 w-4 shrink-0" />
                  <span className="truncate">
                    {user?.email || "Sign in to view your profile"}
                  </span>
                </div>
              </div>

              <Link
                href="/userapplication"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-medium text-white transition-colors hover:bg-blue-700"
              >
                {t("View Applications")}
                <ExternalLink className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-5">
                <p className="text-sm font-medium text-gray-500">{t("Full name")}</p>
                <p className="mt-2 font-semibold text-gray-900">
                  {user?.name || "Not available"}
                </p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-5">
                <p className="text-sm font-medium text-gray-500">
                  {t("Email address")}
                </p>
                <p className="mt-2 break-all font-semibold text-gray-900">
                  {user?.email || "Not available"}
                </p>
              </div>
            </div>

            <div className="mt-8">
              <h3 className="text-lg font-semibold text-gray-900">
                {t("Application activity")}
              </h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-blue-100 bg-blue-50 p-5">
                  <p className="text-sm font-medium text-blue-700">
                    {t("Active applications")}
                  </p>
                  <p className="mt-2 text-3xl font-bold text-blue-900">
                    {isLoadingApplications ? "..." : activeApplications}
                  </p>
                </div>
                <div className="rounded-xl border border-green-100 bg-green-50 p-5">
                  <p className="text-sm font-medium text-green-700">
                    {t("Accepted applications")}
                  </p>
                  <p className="mt-2 text-3xl font-bold text-green-900">
                    {isLoadingApplications ? "..." : acceptedApplications}
                  </p>
                </div>
              </div>
              {applicationLoadError && (
                <p role="alert" className="mt-3 text-sm text-red-600">
                  {t("Unable to load application activity.")}
                </p>
              )}
            </div>
            <div className="mt-8">
              <h3 className="text-lg font-semibold text-gray-900">
                {t("Resume portfolio")}
              </h3>
              <p className="mt-2 text-sm text-gray-600">
                {t("Create resume versions, review invoices and downloads, and choose the resume attached to your internship applications.")}
              </p>
              <Link
                href="/resumebuilder"
                className="mt-3 inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 font-medium text-blue-700 hover:bg-blue-100"
              >
                {t("Manage resumes")}
                <ExternalLink className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-8">
              <h3 className="text-lg font-semibold text-gray-900">{t("Language preference history")}</h3>
              {languageHistoryError ? (
                <p role="alert" className="mt-3 text-sm text-red-600">{t("Unable to load language history.")}</p>
              ) : languageHistory.length === 0 ? (
                <p className="mt-3 text-sm text-gray-600">{t("No language changes recorded.")}</p>
              ) : (
                <ul className="mt-3 divide-y divide-gray-200 rounded-lg border border-gray-200">
                  {languageHistory.slice().reverse().map((entry, entryIndex) => (
                    <li key={`${entry.changedAt}-${entryIndex}`} className="grid gap-1 px-4 py-3 text-sm text-gray-700 sm:grid-cols-2">
                      <span className="font-medium">{languageNames[entry.language as keyof typeof languageNames] || entry.language}</span>
                      <span>{new Date(entry.changedAt).toLocaleString(language)}</span>
                      <span>{t("IP address")}: {entry.ipAddress}</span>
                      <span>{entry.browser} · {entry.device}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
};

export default index;