import axios from "axios";
import {
  ArrowUpRight,
  Calendar,
  Clock,
  DollarSign,
  ExternalLink,
  MapPin,
  X,
} from "lucide-react";
import { useRouter } from "next/router";
import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { selectuser } from "@/Feature/Userslice";
import { useLanguage } from "@/i18n/LanguageContext";
import { auth } from "@/firebase/firebase";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  (process.env.NODE_ENV === "development"
    ? "http://localhost:5000/api"
    : "https://internshala-backend-bsbx.onrender.com/api");

const fallbackInternships: Record<string, any> = {
  "1": {
    _id: "1",
    title: "Frontend Developer Intern",
    company: "TechCorp",
    location: "New York",
    stipend: "$500/month",
    duration: "3 Months",
    startDate: "April 2025",
    category: "Engineering",
    aboutCompany: "TechCorp builds modern digital products.",
    aboutInternship: "Work with the engineering team on real-world web features.",
    whoCanApply: "Students and recent graduates with basic React knowledge.",
    perks: "Certificate, Mentorship, Flexible Work Hours",
    additionalInfo: "A portfolio or GitHub profile is recommended.",
    numberOfOpening: "2",
  },
  "2": {
    _id: "2",
    title: "Data Science Intern",
    company: "DataTech",
    location: "San Francisco",
    stipend: "$800/month",
    duration: "6 Months",
    startDate: "May 2025",
    category: "Data Science",
    aboutCompany: "DataTech helps organizations turn data into decisions.",
    aboutInternship: "Analyze datasets and build reports with the data science team.",
    whoCanApply: "Students familiar with Python, SQL, and data analysis.",
    perks: "Certificate, Mentorship, Paid Internship",
    additionalInfo: "Experience with a data visualization tool is helpful.",
    numberOfOpening: "3",
  },
  "3": {
    _id: "3",
    title: "Marketing Intern",
    company: "MarketPro",
    location: "Los Angeles",
    stipend: "$400/month",
    duration: "4 Months",
    startDate: "June 2025",
    category: "Media",
    aboutCompany: "MarketPro develops campaigns for growing brands.",
    aboutInternship: "Support campaign planning, content creation, and reporting.",
    whoCanApply: "Students interested in marketing and social media.",
    perks: "Certificate, Mentorship, Flexible Work Hours",
    additionalInfo: "Previous campaign or social media experience is a plus.",
    numberOfOpening: "1",
  },
};

// export const internships = [
//   {
//     _id: "1",
//     title: "Frontend Developer Intern",
//     company: "Tech Innovators",
//     location: "Remote",
//     stipend: "$500/month",
//     Duration: "3 Months",
//     StartDate: "March 15, 2025",
//     aboutCompany:
//       "Tech Innovators is a leading software development company specializing in modern web applications.",
//     aboutJob:
//       "As a Frontend Developer Intern, you will work on real-world projects using React.js and Tailwind CSS.",
//     Whocanapply:
//       "Students and fresh graduates with knowledge of HTML, CSS, JavaScript, and React.js.",
//     perks: "Certificate, Letter of Recommendation, Flexible Work Hours",
//     AdditionalInfo: "This is a remote internship with flexible working hours.",
//     numberOfopning: "2",
//   },
//   {
//     _id: "2",
//     title: "Backend Developer Intern",
//     company: "Cloud Systems",
//     location: "San Francisco",
//     stipend: "$800/month",
//     Duration: "4 Months",
//     StartDate: "April 1, 2025",
//     aboutCompany:
//       "Cloud Systems focuses on scalable backend solutions and cloud-based applications.",
//     aboutJob:
//       "As a Backend Developer Intern, you will work with Node.js, Express, and MongoDB.",
//     Whocanapply:
//       "Students with experience in backend technologies and databases.",
//     perks: "Certificate, Networking Opportunities, Paid Internship",
//     AdditionalInfo: "A strong foundation in databases is required.",
//     numberOfopning: "3",
//   },
//   {
//     _id: "3",
//     title: "UI/UX Designer Intern",
//     company: "Creative Minds",
//     location: "New York",
//     stipend: "$600/month",
//     Duration: "6 Months",
//     StartDate: "May 10, 2025",
//     aboutCompany:
//       "Creative Minds is a design agency focused on user experience and interface design.",
//     aboutJob:
//       "As a UI/UX Designer Intern, you will work with Figma, Adobe XD, and design systems.",
//     Whocanapply:
//       "Students passionate about designing intuitive user experiences.",
//     perks: "Mentorship, Hands-on Projects, Letter of Recommendation",
//     AdditionalInfo: "A portfolio is required for application.",
//     numberOfopning: "1",
//   },
// ];

const index = () => {
  const { t } = useLanguage();
  const user = useSelector(selectuser);
  const router = useRouter();
  const { id } = router.query;
  const [internshipData, setInternship] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  useEffect(()=>{
    if (!router.isReady) return;

    const fetchdata=async()=>{
      const fallback =
        typeof id === "string" ? fallbackInternships[id] : undefined;
      setInternship(fallback || null);

      try {
        const res=await axios.get(`${API_BASE_URL}/internship/${id}`)
        setInternship(res.data?.internship || res.data?.data || res.data || fallback)
      } catch (error) {
        console.log(error)
      } finally {
        setIsLoading(false)
      }
    }
    fetchdata()
  },[id, router.isReady])
  const [availability, setAvailability] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [coverLetter, setCoverLetter] = useState("");
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }
  if (!internshipData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-600">{t("Internship not found.")}</p>
      </div>
    );
  }
  const handlesubmitapplication=async()=>{
    if(!coverLetter.trim()){
      alert(t("Please write a cover letter"))
      return
    }
    if(!availability){
      alert(t("Please select your availability"))
      return
    }
    try {
      const firebaseUser = auth.currentUser;
      if (!firebaseUser) {
        alert(t("Please sign in before submitting an internship application."));
        return;
      }
      const applicationdata={
        category:internshipData.category,
        company:internshipData.company,
        coverLetter:coverLetter,
        user,
        Application:id,
        availability
      }
      await axios.post(`${API_BASE_URL}/application`, applicationdata, {
        headers: { Authorization: `Bearer ${await firebaseUser.getIdToken()}` },
      })
      alert(t("Application submitted successfully"))
      router.push('/internship')
    } catch (error) {
      console.error(error)
      alert(t("Failed to submit application"))
    }
  }
  return (
    <div className="mx-auto max-w-4xl px-3 py-5 sm:px-4 sm:py-8">
      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        {/* Header Section */}
        <div className="border-b p-4 sm:p-6">
          <div className="flex items-center space-x-2 text-blue-600 mb-4">
            <ArrowUpRight className="h-5 w-5" />
            <span className="font-medium">{t("Actively Hiring")}</span>
          </div>
          <h1 className="mb-2 break-words text-2xl font-bold text-gray-900 sm:text-3xl">
            {internshipData.title}
          </h1>
          <p className="text-lg text-gray-600 mb-4">{internshipData.company}</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex items-center space-x-2 text-gray-600">
              <MapPin className="h-5 w-5" />
              <span>{internshipData.location}</span>
            </div>
            <div className="flex items-center space-x-2 text-gray-600">
              <DollarSign className="h-5 w-5" />
              <span>{internshipData.stipend}</span>
            </div>
            <div className="flex items-center space-x-2 text-gray-600">
              <Calendar className="h-5 w-5" />
              <span>{internshipData.startDate}</span>
            </div>
          </div>
          <div className="mt-4 flex items-center space-x-2">
            <Clock className="h-4 w-4 text-green-500" />
            <span className="text-green-500 text-sm">
              {t("Posted on")} {internshipData.createdAt}
            </span>
          </div>
        </div>
        {/* Company Section */}
        <div className="border-b p-4 sm:p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">
            {t("About")} {internshipData.company}
          </h2>
          <div className="flex items-center space-x-2 mb-4">
            <a
              href="#"
              className="text-blue-600 hover:text-blue-700 flex items-center space-x-1"
            >
              <span>{t("Visit company website")}</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
          <p className="text-gray-600">{internshipData.aboutCompany}</p>
        </div>
        {/* Internship Details Section */}
        <div className="border-b p-4 sm:p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">
            {t("About the Internship")}
          </h2>
          <p className="text-gray-600 mb-6">{internshipData.aboutInternship}</p>

          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            {t("Who can apply")}
          </h3>
          <p className="text-gray-600 mb-6">{internshipData.whoCanApply}</p>

          <h3 className="text-lg font-semibold text-gray-900 mb-2">{t("Perks")}</h3>
          <p className="text-gray-600 mb-6">{internshipData.perks}</p>

          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            {t("Additional Information")}
          </h3>
          <p className="text-gray-600 mb-6">{internshipData.additionalInfo}</p>

          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            {t("Number of Openings")}
          </h3>
          <p className="text-gray-600">{internshipData.numberOfOpening}</p>
        </div>
        {/* Apply Button */}
        <div className="flex justify-center p-4 sm:p-6">
          <button
            onClick={() => setIsModalOpen(true)}
            className="w-full rounded-lg bg-blue-600 px-6 py-3 text-white transition duration-150 hover:bg-blue-700 sm:w-auto sm:px-8"
          >
            {t("Apply Now")}
          </button>
        </div>
      </div>
      {/* Apply Modal */}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4">
          <div className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white">
            <div className="border-b p-4 sm:p-6">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-900 sm:text-2xl">
                  {t("Apply")} {internshipData.company}
                </h2>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
            </div>
            <div className="space-y-6 p-4 sm:p-6">
              {/* Resume Section */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {t("Your Resume")}
                </h3>
                <p className="text-gray-600">
                  {t("Your default resume, if set in Resume Builder, will be attached automatically.")}
                </p>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {t("Cover Letter")}
                </h3>
                <p className="text-gray-600 mb-2">
                  {t("Why should you be selected for this internship?")}
                </p>
                <textarea
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  className="w-full h-32 p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 text-black"
                  placeholder={t("Write your cover letter here...")}
                ></textarea>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {t("Your Availability")}
                </h3>
                <div className="space-y-3">
                  {[
                    "Yes, I am available to join immediately",
                    "No, I am currently on notice period",
                    "No, I will have to serve notice period",
                    "Other",
                  ].map((option) => (
                    <label key={option} className="flex items-center space-x-2">
                      <input
                        type="radio"
                        name=""
                        id=""
                        value={option}
                        checked={availability === option}
                        onChange={(e) => setAvailability(e.target.value)}
                        className="h-4 w-4 text-blue-600"
                      />
                      <span className="text-gray-700">{t(option)}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="flex justify-end pt-4">
                <button
                  className="w-full rounded-lg bg-blue-600 px-6 py-2 text-white hover:bg-blue-700 sm:w-auto"
                  onClick={handlesubmitapplication}
                >
                  {t("Submit Application")}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default index;