import { auth } from "@/firebase/firebase";
import axios from "axios";
import {
  Award,
  Download,
  FileText,
  GraduationCap,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  (process.env.NODE_ENV === "development"
    ? "http://localhost:5000/api"
    : "https://internshala-backend-bsbx.onrender.com/api");

const listFields = [
  ["education", "Education"],
  ["skills", "Skills"],
  ["workExperience", "Work experience"],
  ["internships", "Internships"],
  ["projects", "Projects"],
  ["certifications", "Certifications"],
  ["achievements", "Achievements"],
  ["languages", "Languages"],
  ["socialLinks", "Social links (one label: URL per line)"],
  ["references", "References"],
] as const;

type ListField = (typeof listFields)[number][0];
type ResumeDetails = {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  careerObjective: string;
  photo: string;
} & Record<ListField, string>;

type ResumeDraft = {
  title: string;
  template: "classic" | "modern" | "minimal";
  themeColor: string;
  font: "Helvetica" | "Times-Roman" | "Courier";
  details: ResumeDetails;
};

type ResumeRecord = {
  _id: string;
  title: string;
  version: number;
  template: ResumeDraft["template"];
  themeColor: string;
  font: ResumeDraft["font"];
  details: Record<string, unknown> & { photo?: string; fullName?: string };
  isDefault: boolean;
  invoice: {
    invoiceNumber: string;
    issuedAt: string;
    amountPaise: number;
    currency: string;
    orderId: string;
    paymentId: string;
  };
  downloads: { downloadedAt: string }[];
};

type PaymentRecord = {
  checkoutId: string;
  title: string;
  invoiceNumber: string;
  status: string;
  attempts: {
    orderId: string;
    status: string;
    paymentId?: string;
    failureReason?: string;
    createdAt: string;
    updatedAt: string;
  }[];
  createdAt: string;
};

type RazorpayPayment = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayOptions = {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: { email: string };
  theme: { color: string };
  handler: (payment: RazorpayPayment) => void;
  modal: { ondismiss: () => void };
};

type RazorpayInstance = {
  open: () => void;
  on: (event: "payment.failed", callback: (event: { error?: { description?: string } }) => void) => void;
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

const emptyDetails = (user: User | null): ResumeDetails => ({
  fullName: user?.displayName || "",
  email: user?.email || "",
  phone: "",
  location: "",
  careerObjective: "",
  education: "",
  skills: "",
  workExperience: "",
  internships: "",
  projects: "",
  certifications: "",
  achievements: "",
  languages: "",
  socialLinks: "",
  references: "",
  photo: "",
});

const splitLines = (value: string) =>
  value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);

const formatDate = (value: string) =>
  new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

const getErrorMessage = (error: unknown) =>
  axios.isAxiosError(error) && typeof error.response?.data?.error === "string"
    ? error.response.data.error
    : error instanceof Error
      ? error.message
      : "Something went wrong. Please try again.";

const ResumeBuilder = () => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [draft, setDraft] = useState<ResumeDraft>({
    title: "My Resume",
    template: "classic",
    themeColor: "#1d4ed8",
    font: "Helvetica",
    details: emptyDetails(null),
  });
  const [resumes, setResumes] = useState<ResumeRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [activeResumeId, setActiveResumeId] = useState<string | null>(null);
  const [checkoutSessionId, setCheckoutSessionId] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);
  const [hasPremiumAccess, setHasPremiumAccess] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isWorking, setIsWorking] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");

  const tokenHeaders = useCallback(async () => {
    if (!firebaseUser) throw new Error("Sign in to use the Resume Builder.");
    return { Authorization: `Bearer ${await firebaseUser.getIdToken()}` };
  }, [firebaseUser]);

  const loadHistory = useCallback(async () => {
    if (!firebaseUser) return;
    const response = await axios.get(`${API_BASE_URL}/resume`, {
      headers: await tokenHeaders(),
    });
    setResumes(response.data.resumes || []);
    setPayments(response.data.paymentHistory || []);
    setHasPremiumAccess(true);
  }, [firebaseUser, tokenHeaders]);

  useEffect(() => {
    return onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        setDraft((current) => ({
          ...current,
          details: {
            ...current.details,
            fullName: current.details.fullName || user.displayName || "",
            email: current.details.email || user.email || "",
          },
        }));
      }
    });
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!firebaseUser) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    loadHistory()
      .catch((error: unknown) => {
        if (axios.isAxiosError(error) && error.response?.status === 403) {
          setHasPremiumAccess(false);
        } else {
          setErrorMessage(getErrorMessage(error));
        }
      })
      .finally(() => setIsLoading(false));
  }, [authReady, firebaseUser, loadHistory]);

  const previewDetails = useMemo(() => {
    const details: Record<string, string | string[]> = {
      fullName: draft.details.fullName || "Your Name",
      email: draft.details.email,
      phone: draft.details.phone,
      location: draft.details.location,
      careerObjective: draft.details.careerObjective,
      photo: draft.details.photo,
    };
    for (const [field] of listFields) {
      details[field] =
        field === "socialLinks"
          ? splitLines(draft.details[field])
          : splitLines(draft.details[field]);
    }
    return details;
  }, [draft.details]);

  const updateDetails = (field: keyof ResumeDetails, value: string) => {
    setDraft((current) => ({
      ...current,
      details: { ...current.details, [field]: value },
    }));
  };

  const toPayload = () => {
    const socialLinks = splitLines(draft.details.socialLinks).map((line) => {
      const separator = line.indexOf(":");
      return {
        label: separator === -1 ? "Link" : line.slice(0, separator).trim(),
        url: separator === -1 ? line.trim() : line.slice(separator + 1).trim(),
      };
    });
    const details: Record<string, unknown> = {
      fullName: draft.details.fullName,
      email: draft.details.email,
      phone: draft.details.phone,
      location: draft.details.location,
      careerObjective: draft.details.careerObjective,
      photo: draft.details.photo,
      socialLinks,
    };
    for (const [field] of listFields) {
      if (field !== "socialLinks") details[field] = splitLines(draft.details[field]);
    }
    return {
      title: draft.title,
      template: draft.template,
      themeColor: draft.themeColor,
      font: draft.font,
      details,
    };
  };

  const requestOtp = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage("");
    setNotice("");
    setIsWorking(true);
    try {
      const response = await axios.post(
        `${API_BASE_URL}/resume/checkout/otp`,
        { resume: toPayload() },
        { headers: await tokenHeaders() },
      );
      setCheckoutSessionId(response.data.sessionId);
      setEmailVerified(false);
      setOtpCode("");
      setNotice(`A verification code was sent to ${response.data.email}.`);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsWorking(false);
    }
  };

  const verifyOtp = async () => {
    setErrorMessage("");
    setIsWorking(true);
    try {
      await axios.post(
        `${API_BASE_URL}/resume/checkout/verify`,
        { sessionId: checkoutSessionId, code: otpCode },
        { headers: await tokenHeaders() },
      );
      setEmailVerified(true);
      setNotice("Email verified. You can now securely pay ₹50 to generate your PDF.");
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
      setEmailVerified(false);
    } finally {
      setIsWorking(false);
    }
  };

  const recordPaymentFailure = async (
    sessionId: string,
    orderId: string,
    reason: string,
    cancelled = false,
  ) => {
    try {
      await axios.post(
        `${API_BASE_URL}/resume/checkout/payment-failed`,
        { sessionId, orderId, reason, cancelled },
        { headers: await tokenHeaders() },
      );
      await loadHistory();
      setNotice(
        cancelled
          ? "Checkout was closed. You can reopen or retry this payment from your history."
          : "Payment did not complete. You can safely retry from your history.",
      );
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsWorking(false);
    }
  };

  const beginPayment = async (sessionId = checkoutSessionId) => {
    setErrorMessage("");
    setNotice("");
    setIsWorking(true);
    try {
      const headers = await tokenHeaders();
      const response = await axios.post(
        `${API_BASE_URL}/resume/checkout/order`,
        { sessionId },
        { headers },
      );
      if (response.data.completed) {
        setActiveResumeId(response.data.resume._id);
        await loadHistory();
        setCheckoutSessionId("");
        setEmailVerified(false);
        setNotice("An earlier payment was confirmed. Your generated resume is ready.");
        setIsWorking(false);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onerror = () => {
        setErrorMessage("Could not load Razorpay Checkout. Please try again.");
        setIsWorking(false);
      };
      script.onload = () => {
        if (!window.Razorpay) {
          setErrorMessage("Razorpay Checkout is unavailable. Please try again.");
          setIsWorking(false);
          return;
        }
        const checkout = new window.Razorpay({
          key: response.data.keyId,
          amount: response.data.amount,
          currency: response.data.currency,
          name: "InternArea",
          description: "Premium Resume PDF generation",
          order_id: response.data.orderId,
          prefill: { email: firebaseUser?.email || "" },
          theme: { color: draft.themeColor },
          handler: async (payment) => {
            try {
              const result = await axios.post(
                `${API_BASE_URL}/resume/checkout/complete`,
                { sessionId, ...payment },
                { headers: await tokenHeaders() },
              );
              setActiveResumeId(result.data.resume._id);
              await loadHistory();
              setCheckoutSessionId("");
              setEmailVerified(false);
              setOtpCode("");
              setNotice("Payment verified. Your resume PDF is ready to download.");
            } catch (error) {
              setErrorMessage(getErrorMessage(error));
            } finally {
              setIsWorking(false);
            }
          },
          modal: {
            ondismiss: () => {
              void recordPaymentFailure(sessionId, response.data.orderId, "Checkout closed by student", true);
            },
          },
        });
        checkout.on("payment.failed", (event) => {
          void recordPaymentFailure(
            sessionId,
            response.data.orderId,
            event.error?.description || "Payment failed",
          );
        });
        setIsWorking(false);
        checkout.open();
      };
      document.body.appendChild(script);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
      setIsWorking(false);
    }
  };

  const downloadResume = async (resumeId: string, title: string) => {
    setErrorMessage("");
    try {
      const response = await axios.get(
        `${API_BASE_URL}/resume/${encodeURIComponent(resumeId)}/download`,
        { headers: await tokenHeaders(), responseType: "blob" },
      );
      const url = URL.createObjectURL(response.data);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${title.replace(/[^\w-]+/g, "_")}_resume.pdf`;
      anchor.click();
      URL.revokeObjectURL(url);
      await loadHistory();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
  };

  const setDefaultResume = async (resumeId: string) => {
    setErrorMessage("");
    try {
      await axios.post(
        `${API_BASE_URL}/resume/${encodeURIComponent(resumeId)}/default`,
        {},
        { headers: await tokenHeaders() },
      );
      await loadHistory();
      setNotice("Default resume updated. It will be attached to your next internship application.");
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
  };

  const recoverPayment = async (sessionId: string) => {
    setErrorMessage("");
    setIsWorking(true);
    try {
      const response = await axios.post(
        `${API_BASE_URL}/resume/checkout/recover`,
        { sessionId },
        { headers: await tokenHeaders() },
      );
      setActiveResumeId(response.data.resume._id);
      await loadHistory();
      setNotice("Payment confirmed. Your generated resume version and invoice are saved.");
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsWorking(false);
    }
  };

  const loadVersionIntoEditor = (resume: ResumeRecord) => {
    const details = resume.details;
    const stringList = (field: ListField) => {
      const value = details[field];
      if (!Array.isArray(value)) return "";
      return value
        .map((item) =>
          typeof item === "object" && item !== null
            ? `${"label" in item ? item.label : ""}: ${"url" in item ? item.url : ""}`
            : String(item),
        )
        .join("\n");
    };
    const nextDetails = emptyDetails(firebaseUser);
    for (const field of ["fullName", "email", "phone", "location", "careerObjective", "photo"] as const) {
      const value = details[field];
      if (typeof value === "string") nextDetails[field] = value;
    }
    for (const [field] of listFields) nextDetails[field] = stringList(field);
    setDraft({
      title: resume.title,
      template: resume.template,
      themeColor: resume.themeColor,
      font: resume.font,
      details: nextDetails,
    });
    setActiveResumeId(resume._id);
    setEmailVerified(false);
    setCheckoutSessionId("");
    setNotice(`Version ${resume.version} loaded. Generate a new paid version to save your changes.`);
  };

  const onPhotoSelected = (file?: File) => {
    if (!file) return;
    if (!["image/jpeg", "image/png"].includes(file.type) || file.size > 1.5 * 1024 * 1024) {
      setErrorMessage("Choose a JPEG or PNG profile photo under 1.5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") updateDetails("photo", reader.result);
    };
    reader.onerror = () => setErrorMessage("Could not read the selected photo.");
    reader.readAsDataURL(file);
  };

  if (!authReady || isLoading) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center">
        <LoaderCircle className="h-7 w-7 animate-spin text-blue-600" aria-label="Loading resume builder" />
      </main>
    );
  }

  if (!firebaseUser) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <LockKeyhole className="mx-auto h-10 w-10 text-blue-600" />
        <h1 className="mt-4 text-2xl font-bold text-gray-900">Sign in to build your resume</h1>
        <p className="mt-2 text-gray-600">Your saved resumes and payment history belong to your account.</p>
      </main>
    );
  }

  if (hasPremiumAccess === false) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center">
        <LockKeyhole className="mx-auto h-10 w-10 text-amber-600" />
        <h1 className="mt-4 text-2xl font-bold text-gray-900">Premium access required</h1>
        <p className="mt-2 text-gray-600">The Resume Builder is available only to Premium student accounts.</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-3 py-8 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <header className="mb-7 rounded-2xl bg-gradient-to-r from-blue-700 to-indigo-600 p-6 text-white sm:p-8">
          <div className="flex items-start gap-4">
            <div className="rounded-xl bg-white/15 p-3"><Sparkles className="h-6 w-6" /></div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-blue-100">Premium student feature</p>
              <h1 className="mt-1 text-2xl font-bold sm:text-3xl">ATS-friendly Resume Builder</h1>
              <p className="mt-2 max-w-2xl text-sm text-blue-50 sm:text-base">
                Create, preview, and save professional resume versions. Email OTP verification is required before the ₹50 generation payment.
              </p>
            </div>
          </div>
        </header>

        {errorMessage && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{errorMessage}</p>}
        {notice && <p role="status" className="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{notice}</p>}

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(360px,0.85fr)]">
          <form onSubmit={requestOtp} className="space-y-5 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-6">
            <fieldset disabled={Boolean(checkoutSessionId) || isWorking} className="space-y-5">
            <section>
              <div className="mb-4 flex items-center gap-2">
                <FileText className="h-5 w-5 text-blue-600" />
                <h2 className="text-lg font-semibold text-slate-900">Resume details</h2>
              </div>
              <label className="mb-4 block text-sm font-medium text-slate-700">
                Resume version name
                <input required maxLength={100} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900" />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                {([
                  ["fullName", "Full name"],
                  ["email", "Contact email"],
                  ["phone", "Phone number"],
                  ["location", "City / location"],
                ] as const).map(([field, label]) => (
                  <label key={field} className="text-sm font-medium text-slate-700">
                    {label}
                    <input required={field !== "location"} type={field === "email" ? "email" : "text"} value={draft.details[field]} onChange={(event) => updateDetails(field, event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900" />
                  </label>
                ))}
              </div>
              <label className="mt-4 block text-sm font-medium text-slate-700">
                Career objective
                <textarea required rows={3} maxLength={1000} value={draft.details.careerObjective} onChange={(event) => updateDetails("careerObjective", event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900" placeholder="Summarize your career goals and the value you bring." />
              </label>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {listFields.map(([field, label]) => (
                  <label key={field} className="text-sm font-medium text-slate-700">
                    {label}
                    <textarea rows={field === "education" || field === "skills" ? 3 : 2} value={draft.details[field]} onChange={(event) => updateDetails(field, event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900" placeholder="One entry per line" />
                  </label>
                ))}
              </div>
              <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-slate-300 p-3 text-sm text-slate-700 hover:border-blue-400">
                <Upload className="h-5 w-5 text-blue-600" />
                <span>Upload profile photo (optional, JPEG/PNG up to 1.5 MB)</span>
                <input type="file" accept="image/jpeg,image/png" onChange={(event) => onPhotoSelected(event.target.files?.[0])} className="sr-only" />
              </label>
              {draft.details.photo && (
                <div className="mt-3 flex items-center gap-3">
                  <img src={draft.details.photo} alt="Resume profile" className="h-14 w-14 rounded-full object-cover" />
                  <button type="button" onClick={() => updateDetails("photo", "")} className="inline-flex items-center gap-1 text-sm text-red-600"><Trash2 className="h-4 w-4" />Remove photo</button>
                </div>
              )}
            </section>

            <section className="border-t border-slate-200 pt-5">
              <h2 className="mb-4 text-lg font-semibold text-slate-900">Template and style</h2>
              <div className="grid gap-3 sm:grid-cols-3">
                {(["classic", "modern", "minimal"] as const).map((template) => (
                  <button key={template} type="button" onClick={() => setDraft({ ...draft, template })} className={`rounded-lg border p-3 text-left capitalize ${draft.template === template ? "border-blue-600 bg-blue-50 text-blue-900 ring-1 ring-blue-600" : "border-slate-200 text-slate-700"}`}>
                    <span className="block font-semibold">{template}</span>
                    <span className="mt-1 block text-xs text-slate-500">Single-column ATS layout</span>
                  </button>
                ))}
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-medium text-slate-700">
                  Font
                  <select value={draft.font} onChange={(event) => setDraft({ ...draft, font: event.target.value as ResumeDraft["font"] })} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2">
                    <option value="Helvetica">Helvetica</option>
                    <option value="Times-Roman">Times New Roman</option>
                    <option value="Courier">Courier</option>
                  </select>
                </label>
                <label className="text-sm font-medium text-slate-700">
                  Accent color
                  <input type="color" value={draft.themeColor} onChange={(event) => setDraft({ ...draft, themeColor: event.target.value })} className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white p-1" />
                </label>
              </div>
            </section>
            </fieldset>

            <section className="border-t border-slate-200 pt-5">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900"><ShieldCheck className="h-5 w-5 text-green-600" />Email verification and payment</h2>
              {!checkoutSessionId ? (
                <button type="submit" disabled={isWorking} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-60">
                  {isWorking ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <ShieldCheck className="h-5 w-5" />}
                  Send OTP to registered email
                </button>
              ) : (
                <div className="mt-4 space-y-3">
                  <label className="block text-sm font-medium text-slate-700">
                    6-digit email code
                    <input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={otpCode} onChange={(event) => setOtpCode(event.target.value.replace(/\D/g, ""))} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); void verifyOtp(); } }} disabled={emailVerified} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 disabled:bg-slate-100" />
                  </label>
                  {!emailVerified ? (
                    <button type="button" disabled={isWorking || otpCode.length !== 6} onClick={() => void verifyOtp()} className="w-full rounded-lg border border-blue-700 px-4 py-2.5 font-semibold text-blue-700 disabled:opacity-50">
                      {isWorking ? "Verifying…" : "Verify OTP"}
                    </button>
                  ) : (
                    <button type="button" disabled={isWorking} onClick={() => void beginPayment()} className="w-full rounded-lg bg-green-700 px-4 py-3 font-semibold text-white hover:bg-green-800 disabled:opacity-60">
                      {isWorking ? "Connecting to Razorpay…" : "Pay ₹50 and generate PDF"}
                    </button>
                  )}
                  <button type="button" onClick={() => { setCheckoutSessionId(""); setOtpCode(""); setEmailVerified(false); }} className="w-full py-1 text-sm text-slate-600 hover:text-slate-900">Cancel this checkout</button>
                </div>
              )}
              <p className="mt-3 text-xs leading-5 text-slate-500">Payment is verified by the server before a PDF is created. Downloads of generated versions are free; each new generated version costs ₹50.</p>
            </section>
          </form>

          <aside className="space-y-5 xl:sticky xl:top-5">
            <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                <h2 className="font-semibold text-slate-900">Live preview</h2>
                <span className="text-xs text-slate-500">ATS-friendly</span>
              </div>
              <ResumePreview draft={draft} details={previewDetails} />
            </section>

            <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
              <div className="mb-4 flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-blue-600" />
                <h2 className="text-lg font-semibold text-slate-900">Saved resume versions</h2>
              </div>
              {resumes.length === 0 ? (
                <p className="text-sm text-slate-500">Your generated versions will appear here with invoices and download history.</p>
              ) : (
                <ul className="space-y-3">
                  {resumes.map((resume) => (
                    <li key={resume._id} className={`rounded-xl border p-3 ${resume._id === activeResumeId ? "border-blue-300 bg-blue-50/50" : "border-slate-200"}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-slate-900">{resume.title} <span className="text-xs font-normal text-slate-500">v{resume.version}</span></p>
                          <p className="mt-1 text-xs text-slate-500">{formatDate(resume.invoice.issuedAt)} · ₹{(resume.invoice.amountPaise / 100).toFixed(2)}</p>
                          <p className="mt-1 break-all text-xs text-slate-500">Invoice {resume.invoice.invoiceNumber}</p>
                          <p className="break-all text-xs text-slate-500">Payment {resume.invoice.paymentId}</p>
                          <p className="mt-1 text-xs text-slate-500">{resume.downloads.length} download{resume.downloads.length === 1 ? "" : "s"}</p>
                          {resume.downloads.length > 0 && (
                            <details className="mt-1 text-xs text-slate-500">
                              <summary className="cursor-pointer">Download history</summary>
                              <ul className="mt-1 space-y-0.5">
                                {resume.downloads.map((download, index) => (
                                  <li key={`${download.downloadedAt}-${index}`}>{formatDate(download.downloadedAt)}</li>
                                ))}
                              </ul>
                            </details>
                          )}
                          {resume.isDefault && <span className="mt-2 inline-flex rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-800">Default for applications</span>}
                        </div>
                        <button type="button" title="Download PDF" onClick={() => void downloadResume(resume._id, resume.title)} className="rounded-lg p-2 text-blue-700 hover:bg-blue-100"><Download className="h-5 w-5" /></button>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-3 text-xs font-medium">
                        <button type="button" onClick={() => loadVersionIntoEditor(resume)} className="text-blue-700 hover:underline">Edit as new version</button>
                        {!resume.isDefault && <button type="button" onClick={() => void setDefaultResume(resume._id)} className="text-slate-700 hover:underline">Set as default</button>}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
              <div className="mb-4 flex items-center gap-2">
                <Award className="h-5 w-5 text-amber-600" />
                <h2 className="text-lg font-semibold text-slate-900">Payment attempts</h2>
              </div>
              {payments.length === 0 ? (
                <p className="text-sm text-slate-500">No payment attempts yet.</p>
              ) : (
                <ul className="space-y-3">
                  {payments.map((payment) => (
                    <li key={payment.checkoutId} className="rounded-lg border border-slate-200 p-3 text-sm">
                      <p className="font-medium text-slate-900">{payment.title}</p>
                      <p className="text-xs text-slate-500">{payment.invoiceNumber} · {formatDate(payment.createdAt)}</p>
                      {payment.attempts.map((attempt) => (
                        <p key={attempt.orderId} className="mt-1 break-all text-xs text-slate-600">
                          {attempt.status.toUpperCase()} · {attempt.orderId}
                          {attempt.paymentId ? ` · ${attempt.paymentId}` : ""}
                          {attempt.failureReason ? ` · ${attempt.failureReason}` : ""}
                        </p>
                      ))}
                      {payment.status !== "paid" && payment.attempts.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-3">
                          <button type="button" disabled={isWorking} onClick={() => void recoverPayment(payment.checkoutId)} className="text-xs font-medium text-blue-700 hover:underline disabled:opacity-50">
                            Check payment / recover resume
                          </button>
                          <button type="button" disabled={isWorking} onClick={() => void beginPayment(payment.checkoutId)} className="text-xs font-medium text-slate-700 hover:underline disabled:opacity-50">
                            Reopen / retry payment
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
};

const ResumePreview = ({
  draft,
  details,
}: {
  draft: ResumeDraft;
  details: Record<string, string | string[]>;
}) => {
  const text = (value: string | string[] | undefined) =>
    Array.isArray(value) ? value.filter(Boolean) : value || "";
  const sections = [
    ["Career objective", text(details.careerObjective)],
    ["Education", text(details.education)],
    ["Skills", text(details.skills)],
    ["Work experience", text(details.workExperience)],
    ["Internships", text(details.internships)],
    ["Projects", text(details.projects)],
    ["Certifications", text(details.certifications)],
    ["Achievements", text(details.achievements)],
    ["Languages", text(details.languages)],
    ["Social links", text(details.socialLinks)],
    ["References", text(details.references)],
  ] as const;
  return (
    <div className="mx-auto min-h-[420px] max-w-[500px] bg-white px-6 py-7 text-slate-800 sm:px-8" style={{ fontFamily: draft.font === "Times-Roman" ? "Georgia, serif" : draft.font === "Courier" ? "Courier New, monospace" : "Arial, sans-serif" }}>
      <div className="flex items-start justify-between gap-3 border-b pb-3" style={{ borderColor: draft.themeColor }}>
        <div className="min-w-0">
          <h3 className="break-words text-xl font-bold" style={{ color: draft.themeColor }}>{String(details.fullName)}</h3>
          <p className="mt-1 break-words text-[11px] text-slate-500">{[details.email, details.phone, details.location].filter(Boolean).join(" · ")}</p>
        </div>
        {draft.details.photo && <img src={draft.details.photo} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover" />}
      </div>
      {sections.map(([heading, content]) => {
        const entries = Array.isArray(content) ? content : content ? [content] : [];
        if (!entries.length) return null;
        return (
          <section key={heading} className="mt-4">
            <h4 className="border-b pb-1 text-[10px] font-bold uppercase tracking-wider" style={{ color: draft.themeColor, borderColor: `${draft.themeColor}55` }}>{heading}</h4>
            <ul className="mt-1.5 space-y-1 text-[11px] leading-relaxed">
              {entries.map((entry, index) => <li key={`${heading}-${index}`} className={heading === "Skills" ? "inline-block rounded bg-slate-100 px-2 py-0.5" : "whitespace-pre-wrap"}>{heading === "Skills" ? entry : `• ${entry}`}</li>)}
            </ul>
          </section>
        );
      })}
    </div>
  );
};

export default ResumeBuilder;
