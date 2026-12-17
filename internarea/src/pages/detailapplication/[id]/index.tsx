import axios from "axios";
import Link from "next/link";
import { useRouter } from "next/router";
import React, { useEffect, useState } from "react";
import { useLanguage } from "@/i18n/LanguageContext";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  (process.env.NODE_ENV === "development"
    ? "http://localhost:5000/api"
    : "https://internshala-clone-y2p2.onrender.com/api");

interface ApplicationDetails {
  _id: string;
  company?: string;
  category?: string;
  coverLetter?: string;
  user?: { name?: string; email?: string } | null;
  createdAt?: string;
  createAt?: string;
  status?: string;
  resumeId?: string;
}

const formatDate = (value: string | undefined, locale: string) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString(locale);
};

const DetailApplication = () => {
  const { t, language } = useLanguage();
  const router = useRouter();
  const { id } = router.query;
  const [application, setApplication] = useState<ApplicationDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!router.isReady) return;

    const fetchApplication = async () => {
      if (typeof id !== "string") {
        setLoadError(t("Invalid application ID"));
        setIsLoading(false);
        return;
      }

      try {
        const response = await axios.get(
          `${API_BASE_URL}/application/${encodeURIComponent(id)}`,
        );
        setApplication(response.data);
      } catch (error) {
        const status = axios.isAxiosError(error)
          ? error.response?.status
          : undefined;
        setLoadError(
          status === 404
            ? t("Application not found.")
            : status
              ? `${t("Unable to load application (HTTP ")}${status}).`
              : t("Unable to reach the application server."),
        );
      } finally {
        setIsLoading(false);
      }
    };

    fetchApplication();
  }, [id, router.isReady]);

  return (
    <main className="min-h-screen bg-gray-50 px-3 py-5 sm:px-4 sm:py-8">
      <div className="mx-auto max-w-3xl rounded-lg bg-white p-4 shadow-sm sm:p-6">
        <Link
          href="/applications"
          className="text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          {t("Back to applications")}
        </Link>

        {isLoading ? (
          <p className="mt-6 text-gray-600">{t("Loading application...")}</p>
        ) : loadError ? (
          <p role="alert" className="mt-6 text-red-600">
            {loadError}
          </p>
        ) : application ? (
          <>
            <h1 className="mt-6 text-xl font-bold text-gray-900 sm:text-2xl">
              {t("Application details")}
            </h1>
            <dl className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-gray-500">{t("Company")}</dt>
                <dd className="break-words font-medium text-gray-900">
                  {application.company || t("Unknown company")}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-gray-500">{t("Category")}</dt>
                <dd className="break-words font-medium text-gray-900">
                  {application.category || t("Uncategorized")}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-gray-500">{t("Applicant")}</dt>
                <dd className="font-medium text-gray-900">
                  {application.user?.name || t("Unknown applicant")}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-gray-500">{t("Email")}</dt>
                <dd className="font-medium text-gray-900">
                  {application.user?.email || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-gray-500">{t("Applied date")}</dt>
                <dd className="font-medium text-gray-900">
                  {formatDate(application.createdAt ?? application.createAt, language)}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-gray-500">{t("Status")}</dt>
                <dd className="font-medium capitalize text-gray-900">
                  {application.status || "pending"}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-gray-500">{t("Resume")}</dt>
                <dd className="font-medium text-gray-900">
                  {application.resumeId ? t("Resume attached") : t("No resume attached")}
                </dd>
              </div>
            </dl>

            <section className="mt-8 border-t border-gray-200 pt-6">
              <h2 className="text-lg font-semibold text-gray-900">
                {t("Cover letter")}
              </h2>
              <p className="mt-2 whitespace-pre-wrap text-gray-700">
                {application.coverLetter || t("No cover letter was provided.")}
              </p>
            </section>
          </>
        ) : null}
      </div>
    </main>
  );
};

export default DetailApplication;
