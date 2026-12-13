
import {
  FaFacebookF,
  FaTwitter,
  FaInstagram,
  FaGooglePlay,
} from "react-icons/fa";
import { useLanguage } from "@/i18n/LanguageContext";

export default function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="bg-gray-800 py-8 text-white sm:py-12">
      <div className="container mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-6 min-[400px]:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          <FooterSection t={t}
            title="Internship by places"
            items={["New York", "Los Angeles", "Chicago", "San Francisco", "Miami", "Seattle"]}
          />

          <FooterSection t={t}
            title="Internship by stream"
            items={["About us", "Careers", "Press", "News", "Media kit", "Contact"]}
          />

          <FooterSection t={t}
            title="Job Places"
            items={["Blogs", "Newsletter", "Events", "Help center", "Tutorials", "Support"]}
            links
          />

          <FooterSection t={t}
            title="Jobs by stream"
            items={["Startups", "Enterprise", "Government", "SaaS", "Marketplaces", "Ecommerce"]}
            links
          />
        </div>

        <hr className="my-10 border-gray-600" />

        <div className="grid grid-cols-1 gap-6 min-[400px]:grid-cols-2 sm:grid-cols-4 lg:grid-cols-6">
          <FooterSection t={t} title="About us" items={["Startups", "Enterprise"]} links />
          <FooterSection t={t} title="Team diary" items={["Startups", "Enterprise"]} links />
          <FooterSection t={t} title="Terms and conditions" items={["Startups", "Enterprise"]} links />
          <FooterSection t={t} title="Sitemap" items={["Startups"]} links />
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-4 text-center sm:mt-10 sm:flex-row sm:text-left">
          <a
            href="/"
            className="flex items-center gap-2 border border-white px-4 py-2 rounded-lg hover:bg-gray-700"
          >
            <FaGooglePlay />
            {t("Get Android App")}
          </a>

          <div className="flex space-x-4">
            <a href="https://facebook.com" aria-label="Facebook">
              <FaFacebookF className="w-6 h-6 hover:text-blue-400 cursor-pointer" />
            </a>

            <a href="https://twitter.com" aria-label="Twitter">
              <FaTwitter className="w-6 h-6 hover:text-blue-400 cursor-pointer" />
            </a>

            <a href="https://instagram.com" aria-label="Instagram">
              <FaInstagram className="w-6 h-6 hover:text-blue-400 cursor-pointer" />
            </a>
          </div>

          <p className="text-sm text-gray-400">
            {t("© Copyright 2026. All Rights Reserved.")}
          </p>
        </div>
      </div>
    </footer>
  );
}

type FooterSectionProps = {
  title: string;
  items: string[];
  links?: boolean;
  t: (message: string) => string;
};

function FooterSection({ title, items, links = false, t }: FooterSectionProps) {
  return (
    <div>
      <h3 className="text-sm font-bold text-gray-300">{t(title)}</h3>

      <div className="flex flex-col items-start mt-4 space-y-3">
        {items.map((item) =>
          links ? (
            <a
              key={item}
              href="/"
              className="text-gray-400 hover:text-blue-400 hover:underline"
            >
              {t(item)}
            </a>
          ) : (
            <p
              key={item}
              className="text-gray-400 hover:text-blue-400 hover:underline cursor-pointer"
            >
              {t(item)}
            </p>
          )
        )}
      </div>
    </div>
  );
}

  
 /*
 import {
  FaFacebookF,
  FaTwitter,
  FaInstagram,
  FaGooglePlay,
} from "react-icons/fa";



export default function Footer() {
  return (
    <footer className="bg-gray-800 text-white py-12">
      <div className="container mx-auto px-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
          <FooterSection title="Internship by places" items={["New York", "Los Angeles", "Chicago", "San Francisco", "Miami", "Seattle"]} />
          <FooterSection title="Internship by stream" items={["About us", "Careers", "Press", "News", "Media kit", "Contact"]} />
          <FooterSection title="Job Places" items={["Blog", "Newsletter", "Events", "Help center", "Tutorials", "Supports"]} links />
          <FooterSection title="Jobs by streams" items={["Startups", "Enterprise", "Government", "SaaS", "Marketplaces", "Ecommerce"]} links />
        </div>

        <hr className="my-10 border-gray-600" />

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
          <FooterSection title="About us" items={["Startups", "Enterprise"]} links />
          <FooterSection title="Team diary" items={["Startups", "Enterprise"]} links />
          <FooterSection title="Terms and conditions" items={["Startups", "Enterprise"]} links />
          <FooterSection title="Sitemap" items={["Startups"]} links />
        </div>

        <div className="mt-10 flex flex-col sm:flex-row justify-between items-center">
          <p className="flex items-center gap-2 border border-white px-4 py-2 rounded-lg cursor-pointer hover:bg-gray-700">
            <i className="bi bi-google-play"></i> Get Android App
          </p>
          <div className="flex space-x-4 mt-4 sm:mt-0">
            <Facebook className="w-6 h-6 hover:text-blue-400 cursor-pointer" />
            <Twitter className="w-6 h-6 hover:text-blue-400 cursor-pointer" />
            <Instagram className="w-6 h-6 hover:text-pink-400 cursor-pointer" />
          </div>
          <p className="mt-4 sm:mt-0 text-sm text-gray-400">© Copyright 2025. All Rights Reserved.</p>
        </div>
      </div>
    </footer>
  );
}

function FooterSection({ title, items, links }:any) {
  return (
    <div>
      <h3 className="text-sm font-bold text-gray-300">{title}</h3>
      <div className="flex flex-col items-start mt-4 space-y-3">
        {items.map((item:any, index:any) =>
          links ? (
            <a key={index} href="/" className="text-gray-400 hover:text-blue-400 hover:underline">
              {item}
            </a>
          ) : (
            <p key={index} className="text-gray-400 hover:text-blue-400 hover:underline cursor-pointer">
              {item}
            </p>
          )
        )}
      </div>
    </div>
  );
}
*/

