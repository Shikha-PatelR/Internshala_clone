import React, { useEffect, useState } from "react";
import {
  Building2,
  Calendar,
  Mail,
  Tag,
  User,
} from "lucide-react";
import axios from "axios";
import { selectuser } from "@/Feature/Userslice";
import { useSelector } from "react-redux";
import { useLanguage } from "@/i18n/LanguageContext";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  (process.env.NODE_ENV === "development"
    ? "http://localhost:5000/api"
    : "https://internshala-backend-bsbx.onrender.com/api");

interface Application {
  _id: string;
  company?: string;
  category?: string;
  user?: { name?: string; email?: string };
  createdAt?: string;
  createAt?: string;
  status?: string;
}

const Applications = [
  {
    _id: "1",
    company: "Tech Corp",
    category: "Software",
    user: { name: "John Doe", email: "john@example.com" },
    createAt: "2024-03-10T12:00:00Z",
    status: "approved",
  },
  {
    _id: "2",
    company: "Health Solutions",
    category: "Healthcare",
    user: { name: "Rahul", email: "jane@example.com" },
    createAt: "2024-03-08T10:30:00Z",
    status: "pending",
  },
  {
    _id: "3",
    company: "EduLearn",
    category: "Education",
    user: { name: "Rahul", email: "alice@example.com" },
    createAt: "2024-03-05T09:15:00Z",
    status: "rejected",
  },
];

const getStatusColor = (status: string) => {
  switch (status.toLowerCase()) {
    case "approved":
      return "bg-green-100 text-green-800";
    case "rejected":
      return "bg-red-100 text-red-800";
    default:
      return "bg-yellow-100 text-yellow-800";
  }
};

const formatAppliedDate = (application: Application, locale: string) => {
  const dateValue = application.createdAt ?? application.createAt;
  if (!dateValue) return "—";

  const date = new Date(dateValue);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString(locale);
};

const index = () => {
  const { t, language } = useLanguage();
  const [searchTerm, setsearchTerm] = useState("");
  const [filter, setFilter] = useState("all");
  const user = useSelector(selectuser);
  const [loadError, setLoadError] = useState<string | null>(null);
  // const [user, setuser] = useState<any>({
  //   name: "Rahul",
  //   email: "xyz@gmail.com",
  //   photo:
  //     "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=64&h=64&fit=crop&crop=faces",
  // });

  const [data, setdata] = useState<Application[]>(Applications);
  useEffect(() => {
    const fetchdata = async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}/application`);
        const applications = Array.isArray(res.data)
          ? res.data
          : res.data?.applications ?? res.data?.data;

        if (!Array.isArray(applications)) {
          throw new Error("The applications API returned an unexpected response.");
        }

        setdata(applications);
      } catch (error) {
        console.warn("Failed to load applications", error);
        setLoadError(t("Unable to load live applications. Showing sample data."));
      }
    };
    fetchdata();
  }, []);

  const userapplications = user?.name
    ? data.filter(
        (application) =>
          application.user?.name?.toLowerCase() === user.name?.toLowerCase()
      )
    : [];
  const filteredapplications = userapplications.filter((application) => {
    const company = application.company?.toLowerCase() ?? "";
    const category = application.category?.toLowerCase() ?? "";
    const query = searchTerm.toLowerCase();
    const status = application.status?.toLowerCase() ?? "pending";
    const searchmatch = company.includes(query) || category.includes(query);

    if (filter === "all") return searchmatch;
    return searchmatch && status === filter;
  });
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow-sm">
          {/* Header */}
          <div className="border-b border-gray-200 px-4 py-4 sm:px-6">
            <h1 className="text-2xl font-bold text-gray-900">{t("My Applications")}</h1>
            <p className="mt-1 text-sm text-gray-500">
              {t("Track and manage your job and internship applications")}
            </p>
          </div>
          {loadError && (
            <p role="alert" className="border-b border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 sm:px-6">
              {loadError}
            </p>
          )}

          {/* Filters and Search */}
          <div className="border-b border-gray-200 p-4 sm:p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex-1 w-full">
                <div className="relative">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setsearchTerm(e.target.value)}
                    placeholder={t("Search by company, category, or applicant...")}
                    className="text-black w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <Mail className="absolute top-3 left-3 text-gray-400" />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setFilter("all")}
                  className={`rounded-lg px-3 py-2 text-sm font-medium sm:px-4 ${
                    filter === "all"
                      ? "bg-blue-100 text-blue-800"
                      : "bg-gray-100 text-gray-800"
                  }`}
                >
                  {t("All")}
                </button>
                <button
                  onClick={() => setFilter("pending")}
                  className={`rounded-lg px-3 py-2 text-sm font-medium sm:px-4 ${
                    filter === "pending"
                      ? "bg-yellow-100 text-yellow-800"
                      : "bg-gray-100 text-gray-800"
                  }`}
                >
                  {t("Pending")}
                </button>
                <button
                  onClick={() => setFilter("approved")}
                  className={`rounded-lg px-3 py-2 text-sm font-medium sm:px-4 ${
                    filter === "approved"
                      ? "bg-green-100 text-green-800"
                      : "bg-gray-100 text-gray-800"
                  }`}
                >
                  {t("Approved")}
                </button>
                <button
                  onClick={() => setFilter("rejected")}
                  className={`rounded-lg px-3 py-2 text-sm font-medium sm:px-4 ${
                    filter === "rejected"
                      ? "bg-red-100 text-red-800"
                      : "bg-gray-100 text-gray-800"
                  }`}
                >
                  {t("Rejected")}
                </button>
              </div>
            </div>
          </div>
          {/* Applications List */}
          <div className="overflow-x-auto overscroll-x-contain">
            <table className="min-w-[680px] divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    {t("Company & Category")}
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    {t("Applicant")}
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    {t("Applied Date")}
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    {t("Status")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredapplications.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-gray-500">
                      {t("No applications found.")}
                    </td>
                  </tr>
                ) : filteredapplications.map((application) => (
                  <tr key={application._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10 flex items-center justify-center bg-blue-100 rounded-full">
                          <Building2 className="h-5 w-5 text-blue-600" />
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {application.company || t("Unknown company")}
                          </div>
                          <div className="flex items-center text-sm text-gray-500">
                            <Tag className="h-4 w-4 mr-1" />
                            {application.category || t("Uncategorized")}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10 flex items-center justify-center bg-gray-100 rounded-full">
                          <User className="h-5 w-5 text-gray-600" />
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {application.user?.name || t("You")}
                          </div>
                          <div className="text-sm text-gray-500">
                            {application.user?.email || ""}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm text-gray-500">
                        <Calendar className="h-4 w-4 mr-1" />
                        {formatAppliedDate(application, language)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(
                          application.status || "pending"
                        )}`}
                      >
                        {t(application.status || "pending")}
                      </span>
                    </td>
                  
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default index;