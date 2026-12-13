import { useEffect, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination, Autoplay } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import {
  ArrowUpRight,
  Banknote,
  Calendar,
  ChevronRight,
  MapPin,
} from "lucide-react";
import Link from "next/link";
import axios from "axios";
import { useLanguage } from "@/i18n/LanguageContext";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  (process.env.NODE_ENV === "development"
    ? "http://localhost:5000/api"
    : "https://internshala-backend-bsbx.onrender.com/api");

const newestFirst = (items: any[]) =>
  [...items].sort((first, second) => {
    const firstDate = Date.parse(first.createdAt ?? first.createAt ?? "");
    const secondDate = Date.parse(second.createdAt ?? second.createAt ?? "");
    return (
      (Number.isNaN(secondDate) ? 0 : secondDate) -
      (Number.isNaN(firstDate) ? 0 : firstDate)
    );
  });

function SvgSlider() {
  const { t } = useLanguage();
  const categories = [
    "Big Brands",
    "Work From Home",
    "Part-time",
    "MBA",
    "Engineering",
    "Media",
    "Design",
    "Data Science",
  ];
  // const internships = [
  //   {
  //     _id: "1",
  //     title: "Software Engineering Intern",
  //     company: "Google",
  //     location: "Remote",
  //     stipend: "$1,500/month",
  //     duration: "3 months",
  //     category: "Engineering",
  //   },
  //   {
  //     _id: "2",
  //     title: "Marketing Intern",
  //     company: "Meta",
  //     location: "New York",
  //     stipend: "$1,200/month",
  //     duration: "6 months",
  //     category: "Media",
  //   },
  //   {
  //     _id: "3",
  //     title: "Graphic Design Intern",
  //     company: "Adobe",
  //     location: "San Francisco",
  //     stipend: "$1,000/month",
  //     duration: "4 months",
  //     category: "Design",
  //   },
  // ];

  // const jobs = [
  //   {
  //     _id: "101",
  //     title: "Frontend Developer",
  //     company: "Amazon",
  //     location: "Seattle",
  //     CTC: "$100K/year",
  //     Experience: "2+ years",
  //     category: "Engineering",
  //   },
  //   {
  //     _id: "102",
  //     title: "Data Analyst",
  //     company: "Microsoft",
  //     location: "Remote",
  //     CTC: "$90K/year",
  //     Experience: "1+ years",
  //     category: "Data Science",
  //   },
  //   {
  //     _id: "103",
  //     title: "UX Designer",
  //     company: "Apple",
  //     location: "California",
  //     CTC: "$110K/year",
  //     Experience: "3+ years",
  //     category: "Design",
  //   },
  // ];
  const slides = [
    {
      pattern: "pattern-1",
      title: "Start Your Career Journey",
      bgColor: "bg-indigo-600",
    },
    {
      pattern: "pattern-2",
      title: "Learn From The Best",
      bgColor: "bg-blue-600",
    },
    {
      pattern: "pattern-3",
      title: "Grow Your Skills",
      bgColor: "bg-purple-600",
    },
    {
      pattern: "pattern-4",
      title: "Connect With Top Companies",
      bgColor: "bg-teal-600",
    },
  ];

  const stats = [
    { number: "300K+", label: "companies hiring" },
    { number: "10K+", label: "new openings everyday" },
    { number: "21Mn+", label: "active students" },
    { number: "600K+", label: "learners" },
  ];
  const [internships, setinternship] = useState<any[]>([]);
  const [isInternshipsLoading, setIsInternshipsLoading] = useState(true);
  const [internshipsLoadError, setInternshipsLoadError] = useState(false);
  const [jobs, setjob] = useState<any>([]);
  const [isJobsLoading, setIsJobsLoading] = useState(true);
  const [jobsLoadError, setJobsLoadError] = useState(false);
  useEffect(() => {
    const fetchInternships = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/internship`);
        const internshipData = Array.isArray(response.data)
          ? response.data
          : response.data?.internships || response.data?.data || [];
        setinternship(newestFirst(internshipData));
      } catch (error) {
        console.error("Failed to load home page internships:", error);
        setInternshipsLoadError(true);
      } finally {
        setIsInternshipsLoading(false);
      }
    };

    const fetchJobs = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/job`);
        const jobData = Array.isArray(response.data)
          ? response.data
          : response.data?.jobs || response.data?.data || [];
        setjob(newestFirst(jobData));
      } catch (error) {
        console.error("Failed to load home page jobs:", error);
        setJobsLoadError(true);
      } finally {
        setIsJobsLoading(false);
      }
    };

    void Promise.all([fetchInternships(), fetchJobs()]);
  }, []);
  const [selectedCategory, setSelectedCategory] = useState("");
  const filteredInternships = internships.filter(
    (item: any) => !selectedCategory || item.category === selectedCategory
  );
  const filteredJobs = jobs.filter(
    (item: any) => !selectedCategory || item.category === selectedCategory
  );
  const latestInternships = filteredInternships.slice(0, 3);
  const latestJobs = filteredJobs.slice(0, 3);
  return (
    <div className="mx-auto max-w-7xl px-3 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* hero section */}
      <div className="mb-8 text-center sm:mb-12">
        <h1 className="mb-4 text-3xl font-bold text-gray-900 sm:text-4xl">
          {t("Make your dream career a reality")}
        </h1>
        <p className="text-lg text-gray-600 sm:text-xl">{t("Trending on InternArea 🔥")}</p>
      </div>
      {/* Swiper section */}
      <div className="mb-10 sm:mb-16">
        <Swiper
          modules={[Navigation, Pagination, Autoplay]}
          spaceBetween={30}
          slidesPerView={1}
          navigation
          pagination={{ clickable: true }}
          autoplay={{ delay: 5000 }}
          className="rounded-xl overflow-hidden shadow-lg"
        >
          {slides.map((slide, index) => (
            <SwiperSlide key={index}>
              <div className={`relative h-56 sm:h-72 lg:h-100 ${slide.bgColor}`}>
                {/* SVG Pattern Background */}
                <div className="absolute inset-0 opacity-20">
                  <svg
                    className="w-full h-full"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    {slide.pattern === "pattern-1" && (
                      <pattern
                        id="pattern-1"
                        x="0"
                        y="0"
                        width="20"
                        height="20"
                        patternUnits="userSpaceOnUse"
                      >
                        <circle cx="10" cy="10" r="3" fill="white" />
                      </pattern>
                    )}
                    {slide.pattern === "pattern-2" && (
                      <pattern
                        id="pattern-2"
                        x="0"
                        y="0"
                        width="40"
                        height="40"
                        patternUnits="userSpaceOnUse"
                      >
                        <rect
                          x="15"
                          y="15"
                          width="10"
                          height="10"
                          fill="white"
                        />
                      </pattern>
                    )}
                    {slide.pattern === "pattern-3" && (
                      <pattern
                        id="pattern-3"
                        x="0"
                        y="0"
                        width="40"
                        height="40"
                        patternUnits="userSpaceOnUse"
                      >
                        <path d="M0 20 L20 0 L40 20 L20 40 Z" fill="white" />
                      </pattern>
                    )}
                    {slide.pattern === "pattern-4" && (
                      <pattern
                        id="pattern-4"
                        x="0"
                        y="0"
                        width="60"
                        height="60"
                        patternUnits="userSpaceOnUse"
                      >
                        <path d="M30 5 L55 30 L30 55 L5 30 Z" fill="white" />
                      </pattern>
                    )}
                    <rect
                      x="0"
                      y="0"
                      width="100%"
                      height="100%"
                      fill={`url(#${slide.pattern})`}
                    />
                  </svg>
                </div>

                {/* Content */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <h2 className="px-4 text-center text-2xl font-bold text-white sm:text-3xl lg:text-4xl">
                    {t(slide.title)}
                  </h2>
                </div>
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
      {/* Category section */}
      <div className="mb-12">
        <h2 className="mb-5 text-xl font-bold text-gray-900 sm:mb-6 sm:text-2xl">
          {t("Latest internships on Intern Area")}
        </h2>
        <div className="flex flex-wrap items-center gap-2 sm:gap-4">
          <span className="w-full font-medium text-gray-700 sm:w-auto">{t("POPULAR CATEGORIES:")}</span>
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`rounded-full px-3 py-2 text-sm transition-colors sm:px-4 sm:text-base ${
                selectedCategory === category
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {t(category)}
            </button>
          ))}
        </div>
      </div>
      <div className="mb-12">
        {isInternshipsLoading ? (
          <p className="text-gray-600">{t("Loading latest internships...")}</p>
        ) : internshipsLoadError ? (
          <p role="alert" className="text-red-600">
            {t("Unable to load the latest internships.")}
          </p>
        ) : latestInternships.length === 0 ? (
          <p className="text-gray-600">{t("No internships currently posted.")}</p>
        ) : (
          <div className="mb-12 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3 sm:mb-16">
            {latestInternships.map((internship: any) => (
              <div
                key={internship._id}
                className="rounded-lg bg-white p-4 shadow-md transition-transform sm:p-6 hover:scale-105"
              >
                <div className="flex items-center gap-2 text-blue-600 mb-4">
                  <ArrowUpRight size={20} />
                  <span className="font-medium">{t("Actively Hiring")}</span>
                </div>
                <h3 className="text-lg font-semibold mb-2 text-gray-800">
                  {internship.title}
                </h3>
                <p className="text-gray-500 mb-4">{internship.company}</p>
                <div className="space-y-3 text-gray-600">
                  <div className="flex items-center gap-2">
                    <MapPin size={18} />
                    <span>{internship.location}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Banknote size={18} />
                    <span>{internship.stipend}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar size={18} />
                    <span>
                      {internship.startDate ||
                        internship.StartDate ||
                        t("Start date not specified")}
                    </span>
                  </div>
                </div>
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-sm">
                    {t("Internship")}
                  </span>
                  <Link
                    href={`/detailinternship/${internship._id}`}
                    className="text-blue-600 hover:text-blue-700 flex items-center gap-1"
                  >
                    {t("View details")}
                    <ChevronRight size={16} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="mb-12">
        <h2 className="mb-5 text-xl font-bold text-gray-900 sm:mb-6 sm:text-2xl">{t("Latest Jobs")}</h2>
        {isJobsLoading ? (
          <p className="text-gray-600">{t("Loading latest jobs...")}</p>
        ) : jobsLoadError ? (
          <p role="alert" className="text-red-600">
            {t("Unable to load the latest jobs.")}
          </p>
        ) : latestJobs.length === 0 ? (
          <p className="text-gray-600">{t("No jobs currently posted.")}</p>
        ) : (
          <div className="mb-12 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3 sm:mb-16">
            {latestJobs.map((job: any) => (
              <div
                key={job._id}
                className="rounded-lg bg-white p-4 shadow-md transition-transform sm:p-6 hover:scale-105"
              >
                <div className="flex items-center gap-2 text-blue-600 mb-4">
                  <ArrowUpRight size={20} />
                  <span className="font-medium">{t("Actively Hiring")}</span>
                </div>
                <h3 className="text-lg font-semibold mb-2 text-gray-800">
                  {job.title}
                </h3>
                <p className="text-gray-500 mb-4">{job.company}</p>
                <div className="space-y-3 text-gray-600">
                  <div className="flex items-center gap-2">
                    <MapPin size={18} />
                    <span>{job.location}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Banknote size={18} />
                    <span>{job.CTC}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar size={18} />
                    <span>{job.Experience || t("Experience not specified")}</span>
                  </div>
                </div>
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-sm">
                    {t("Jobs")}
                  </span>
                  <Link
                    href={`/detailjob/${job._id}`}
                    className="text-blue-600 hover:text-blue-700 flex items-center gap-1"
                  >
                    {t("View details")}
                    <ChevronRight size={16} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {/* Stat Section  */}
      <div className="mb-12 rounded-xl bg-white p-5 shadow-lg sm:mb-16 sm:p-8">
        <div className="grid grid-cols-2 gap-5 sm:gap-8 md:grid-cols-4">
          {stats.map((stat, index) => (
            <div key={index} className="text-center">
              <div className="mb-2 text-3xl font-bold text-blue-600 sm:text-4xl">
                {stat.number}
              </div>
              <div className="text-gray-600">{t(stat.label)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default SvgSlider;
