import axios from "axios";
import {
  Building2,
  Calendar,
  CheckCircle2,
  Mail,
  Tag,
  User,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { useLanguage } from "@/i18n/LanguageContext";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  (process.env.NODE_ENV === "development"
    ? "http://localhost:5000/api"
    : "https://internshala-backend-bsbx.onrender.com/api");

const getStatusColor = (status: any) => {
  switch (status.toLowerCase()) {
    case "approved":
      return "bg-green-100 text-green-800";
    case "rejected":
      return "bg-red-100 text-red-800";
    default:
      return "bg-yellow-100 text-yellow-800";
  }
};

const formatAppliedDate = (application: any, locale: string) => {
  const dateValue = application.createdAt ?? application.createAt;
  if (!dateValue) return "—";

  const date = new Date(dateValue);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString(locale);
};

const index = () => {
  const { t, language } = useLanguage();
  const [searchTerm, setsearchTerm] = useState("");
  const [filter, setFilter] = useState("all");
  const [data, setdata] = useState<any[]>([]);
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
        console.error("Failed to load applications:", error);
        setdata([]);
        toast.error(t("Unable to load applications"));
      }
    };
    fetchdata();
  }, []);
  // console.log(data);
  const filteredapplications = data.filter((application: any) => {
    const company = application.company?.toLowerCase() ?? "";
    const category = application.category?.toLowerCase() ?? "";
    const applicant = application.user?.name?.toLowerCase() ?? "";
    const status = application.status?.toLowerCase() ?? "pending";
    const query = searchTerm.toLowerCase();

    const searchmatch =
      company.includes(query) ||
      category.includes(query) ||
      applicant.includes(query);
    if (filter === "all") return searchmatch;
    return searchmatch && status === filter;
  });
  const handleacceptandreject = async (id: any, action: any) => {
    try {
      const res = await axios.put(
        `${API_BASE_URL}/application/${id}`,
        { action }
      );
      const updateappliacrtion = data.map((app: any) =>
        app._id === id ? res.data.data : app
      );
      setdata(updateappliacrtion);
      toast.success(t("updated successfully"));
    } catch (error) {
      console.log(error);
      toast.error(t("error updating"));
    }
  };
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
        <div className="bg-white rounded-lg shadow-sm">
          {/* Header */}
          <div className="border-b border-gray-200 px-4 py-4 sm:px-6">
            <h1 className="text-2xl font-bold text-gray-900">{t("Applications")}</h1>
            <p className="mt-1 text-sm text-gray-500">
              {t("Manage and review all applications")}
            </p>
          </div>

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
            <table className="min-w-[760px] divide-y divide-gray-200">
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
                  <th
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                  >
                    {t("Actions")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredapplications.map((application) => (
                  <tr key={application._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10 flex items-center justify-center bg-blue-100 rounded-full">
                          <Building2 className="h-5 w-5 text-blue-600" />
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {application.company}
                          </div>
                          <div className="flex items-center text-sm text-gray-500">
                            <Tag className="h-4 w-4 mr-1" />
                            {application.category}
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
                            {application.user?.name || t("Unknown applicant")}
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
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex items-center space-x-3">
                        <Link
                          href={`/detailapplication/${application._id}`}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          {t("View Details")}
                        </Link>
                        <button
                          onClick={() => {
                            handleacceptandreject(application._id, "accepted");
                            /* Handle approve */
                          }}
                          className="text-green-600 hover:text-green-900"
                        >
                          <CheckCircle2 className="h-5 w-5" />
                        </button>
                        <button
                          onClick={() => {
                            handleacceptandreject(application._id, "rejected");
                            /* Handle reject */
                          }}
                          className="text-red-600 hover:text-red-900"
                        >
                          <XCircle className="h-5 w-5" />
                        </button>
                      </div>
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