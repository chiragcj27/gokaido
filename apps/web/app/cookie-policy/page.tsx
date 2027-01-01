import type { Metadata } from "next";
import Link from "next/link";
import { CookieSettingsButton } from "../components/CookieConsent/CookieConsent";
import LegalPage, { type LegalSection, LegalTable, PrivacyEmail } from "../components/LegalPage/LegalPage";
import { COMPANY, siteDomain } from "../lib/legal";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description: "Which cookies and browser storage the Gokaido website uses, why, and how you can control them.",
  alternates: { canonical: "/cookie-policy" },
};

// Not in the client's legal docs; written from what the storefront actually stores.
// KEEP IN SYNC: the "What we store" table must list every localStorage / sessionStorage key
// and cookie the site sets (grep apps/web for localStorage, sessionStorage, document.cookie),
// and section 5 must change when any analytics / marketing tag (GA4, GTM, Meta Pixel) is added:
// load it only through whenConsented() in lib/cookieConsent.ts, list it here, and bump
// CONSENT_VERSION there so everyone is asked again.

const sections: LegalSection[] = [
  {
    id: "about",
    title: "About this policy",
    content: (
      <>
        <p>
          This Cookie Policy explains how {COMPANY.name} (&ldquo;Gokaido Sports&rdquo;, &ldquo;We&rdquo;,
          &ldquo;Us&rdquo; or &ldquo;Our&rdquo;) uses cookies and similar technologies on the website at{" "}
          <strong>{siteDomain()}</strong> (the &ldquo;Website&rdquo;). It forms part of Our{" "}
          <Link href="/privacy-policy">Privacy Policy</Link>, which explains how We handle Your personal data more
          generally.
        </p>
      </>
    ),
  },
  {
    id: "what-are-cookies",
    title: "What cookies and browser storage are",
    content: (
      <>
        <p>
          <strong>Cookies</strong> are small text files that a website places on Your device when You visit it. They
          are sent back to the website on later visits, which lets it recognise Your browser.
        </p>
        <p>
          <strong>Browser storage</strong> (&ldquo;local storage&rdquo; and &ldquo;session storage&rdquo;) works in a
          similar way, but the information stays in Your browser and is not sent automatically with every request.
          Session storage is cleared when You close the tab; local storage stays until it is cleared by the Website or by
          You.
        </p>
        <p>In this policy, &ldquo;cookies&rdquo; refers to all of these technologies.</p>
      </>
    ),
  },
  {
    id: "what-we-use",
    title: "What we store",
    content: (
      <>
        <p>
          The Website uses browser storage for the following purposes, all of which are needed for the Website to work or
          to remember choices You have made. None of them is used for advertising or tracking:
        </p>
        <LegalTable
          head={["Name", "Purpose", "Type", "How long"]}
          rows={[
            [
              <code key="k">gokaido_auth</code>,
              "Keeps You signed in after You verify Your mobile number with an OTP.",
              "Strictly necessary · local storage",
              "Until You sign out",
            ],
            [
              <code key="k">gokaido:cart</code>,
              "Remembers the Products in Your bag, so they are still there when You come back.",
              "Strictly necessary · local storage",
              "Until You check out or remove them",
            ],
            [
              <code key="k">gokaido:coupon</code>,
              "Remembers the discount code You applied to Your bag.",
              "Strictly necessary · local storage",
              "Until You check out or remove it",
            ],
            [
              <code key="k">gokaido:guest-id</code>,
              "A random identifier that links Your bag to Your order when You check out without an account. It does not identify You personally.",
              "Strictly necessary · local storage",
              "Until cleared",
            ],
            [
              <code key="k">gokaido:pending-order</code>,
              "Remembers the order being paid for while You are on ICICI Bank's payment page, so We can show You the result when You return.",
              "Strictly necessary · session storage",
              "Until You close the tab",
            ],
            [
              <code key="k">gokaido:pincode</code>,
              "Remembers the delivery pincode You entered, so You don't have to type it on every product page.",
              "Functional · local storage",
              "Until cleared",
            ],
            [
              <code key="k">gokaido:recent-searches</code>,
              "Shows Your recent searches in the search box. Kept only on Your device.",
              "Functional · local storage",
              "Until cleared",
            ],
            [
              <code key="k">gokaido:recently-viewed</code>,
              "Shows the Products You looked at recently. The list is kept only on Your device and is not linked to Your account.",
              "Functional · local storage",
              "Until cleared",
            ],
            [
              <code key="k">gokaido:hero-intro:…</code>,
              "Plays a product page's opening animation only once per visit.",
              "Functional · session storage",
              "Until You close the tab",
            ],
            [
              <code key="k">gokaido:cookie-consent</code>,
              "Remembers Your cookie choices and when You made them, so We don't ask again on every page.",
              "Strictly necessary · local storage",
              "Until You change Your choice or clear it",
            ],
          ]}
        />
        <p>
          Strictly necessary storage cannot be switched off on the Website, because signing in, the bag and checkout
          would not work without it. You can still clear it from Your browser at any time (see section 6).
        </p>
      </>
    ),
  },
  {
    id: "third-party",
    title: "Third-party cookies",
    content: (
      <>
        <p>
          Some features of the Website load content from, or take You to, other companies. Those companies may set their
          own cookies, which are governed by their own cookie and privacy policies, not by Us:
        </p>
        <LegalTable
          head={["Provider", "When", "More information"]}
          rows={[
            [
              "ICICI Bank (payment gateway)",
              "When You are on ICICI Bank's payment page to pay for an order.",
              "ICICI Bank's privacy policy",
            ],
            [
              "Instagram (Meta)",
              "When a page shows an embedded Instagram reel.",
              <a key="l" href="https://privacycenter.instagram.com/policies/cookies/" target="_blank" rel="noopener noreferrer">
                Instagram cookie policy
              </a>,
            ],
            [
              "YouTube (Google) and Vimeo",
              "When a blog post contains an embedded video.",
              <span key="l">
                <a href="https://policies.google.com/technologies/cookies" target="_blank" rel="noopener noreferrer">
                  Google
                </a>
                {" · "}
                <a href="https://vimeo.com/cookie_policy" target="_blank" rel="noopener noreferrer">
                  Vimeo
                </a>
              </span>,
            ],
          ]}
        />
        <p>
          Links to WhatsApp, Google Maps and Our social media pages take You to those services; they set their cookies
          only once You are on their sites.
        </p>
      </>
    ),
  },
  {
    id: "analytics-marketing",
    title: "Analytics and marketing cookies",
    content: (
      <>
        <p>
          On Your first visit, a cookie banner asks whether We may use two optional kinds of cookies:
        </p>
        <ul>
          <li>
            <strong>Analytics cookies</strong> help Us understand how the Website is used, such as which pages are
            visited, so We can improve it.
          </li>
          <li>
            <strong>Marketing cookies</strong> are used to show You relevant Gokaido offers and adverts on other sites
            and to measure how they perform.
          </li>
        </ul>
        <p>
          You can accept all, reject all or choose each kind separately. Optional cookies are only set after You accept
          them; rejecting them does not affect how the Website works. At present the Website does not use any analytics
          or marketing tools, so no optional cookies are set even if You accept. Before We add one (such as Google
          Analytics or the Meta Pixel), We will list it in this policy.
        </p>
        <p>
          You can change Your choice at any time from &ldquo;Cookie Settings&rdquo; at the bottom of every page, or
          here: <CookieSettingsButton className="cursor-pointer border-0 bg-transparent p-0 font-semibold text-paper underline decoration-red underline-offset-[3px] hover:text-red">Open cookie settings</CookieSettingsButton>.
        </p>
      </>
    ),
  },
  {
    id: "managing",
    title: "Managing cookies",
    content: (
      <>
        <p>
          You can view and delete cookies and site data, or block them, in Your browser&rsquo;s settings. Most browsers
          let You do this for a single website. Help pages for common browsers:
        </p>
        <ul>
          <li>
            <a href="https://support.google.com/chrome/answer/95647" target="_blank" rel="noopener noreferrer">
              Google Chrome
            </a>
          </li>
          <li>
            <a href="https://support.apple.com/guide/safari/manage-cookies-sfri11471/mac" target="_blank" rel="noopener noreferrer">
              Safari
            </a>
          </li>
          <li>
            <a
              href="https://support.mozilla.org/kb/clear-cookies-and-site-data-firefox"
              target="_blank"
              rel="noopener noreferrer"
            >
              Mozilla Firefox
            </a>
          </li>
          <li>
            <a
              href="https://support.microsoft.com/microsoft-edge/delete-cookies-in-microsoft-edge-63947406-40ac-c3b8-57b9-2a946a29ae09"
              target="_blank"
              rel="noopener noreferrer"
            >
              Microsoft Edge
            </a>
          </li>
        </ul>
        <p>
          Clearing the Website&rsquo;s data will sign You out, empty Your bag and forget Your recent searches and
          pincode. Blocking it altogether will stop sign-in and checkout from working. Items saved to Your wishlist, Your
          orders and Your reward points are stored in Your Account, not in Your browser, and are not affected.
        </p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    content: (
      <p>
        We will update this policy whenever We change the cookies or browser storage the Website uses. The &ldquo;Last
        updated&rdquo; date at the top of this page shows when it last changed.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact us",
    content: (
      <p>
        If You have any questions about this policy or how We use cookies, please write to Us at <PrivacyEmail />, or
        see the contact details in Our <Link href="/privacy-policy#contact">Privacy Policy</Link>.
      </p>
    ),
  },
];

export default function CookiePolicyPage() {
  return (
    <LegalPage
      title="Cookie Policy"
      href="/cookie-policy"
      intro={
        <p className="m-0">
          Which cookies and browser storage the Gokaido website uses, why, and how You can control them.
        </p>
      }
      sections={sections}
    />
  );
}
