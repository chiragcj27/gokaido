import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { type LegalSection, LegalTable, Pending, PrivacyEmail } from "../components/LegalPage/LegalPage";
import { COMPANY, LEGAL_CONTACT, siteDomain } from "../lib/legal";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How Gokaido Sports Private Limited collects, uses, shares and protects your personal data when you use the Gokaido website.",
  alternates: { canonical: "/privacy-policy" },
};

// Website-only version of the client's "Privacy Policy for Website & Mobile Application"
// (22-06-2026). Kept to how this site actually works: OTP login (no passwords, no social
// login), ICICI Bank's hosted payment page, MSG91 messages, AI-assisted search, website-only
// rewards. App-store clauses are dropped; the app has its own policy.

const sections: LegalSection[] = [
  {
    id: "introduction",
    title: "Introduction and commitment to privacy",
    content: (
      <>
        <p>
          {COMPANY.name} (CIN: {COMPANY.cin}), having its registered office at {COMPANY.registeredOffice}{" "}
          (&ldquo;Company&rdquo;, &ldquo;Gokaido Sports&rdquo;, &ldquo;We&rdquo;, &ldquo;Us&rdquo; or
          &ldquo;Our&rdquo;), is strongly committed to protecting the privacy and security of the personal information
          of its users.
        </p>
        <p>
          This Privacy Policy (&ldquo;Policy&rdquo;) describes how We collect, use, store, share and protect the
          personal data and sensitive personal data or information (&ldquo;SPDI&rdquo;) of persons who access and use
          the website at <strong>{siteDomain()}</strong> (the &ldquo;Website&rdquo;), and is published in accordance
          with:
        </p>
        <ol>
          <li>
            Rule 4 of the Information Technology (Reasonable Security Practices and Procedures and Sensitive Personal
            Data or Information) Rules, 2011 (&ldquo;SPDI Rules&rdquo;);
          </li>
          <li>The Information Technology Act, 2000 (&ldquo;IT Act&rdquo;), as amended;</li>
          <li>
            The Digital Personal Data Protection Act, 2023 (&ldquo;DPDPA&rdquo;), to the extent it is in force and
            applicable;
          </li>
          <li>The Consumer Protection Act, 2019 and the Consumer Protection (E-Commerce) Rules, 2020.</li>
        </ol>
        <p>
          This Policy applies to the Website only. The Gokaido mobile application is a separate service with its own
          accounts, reward points and privacy policy; data is not shared between the Website and the app.
        </p>
        <p>
          By accessing or using the Website, You acknowledge that You have read, understood and agree to the
          collection, use and disclosure of Your personal data as described in this Policy. This Policy is incorporated
          by reference into Our <Link href="/terms-of-service">Terms of Service</Link>.
        </p>
      </>
    ),
  },
  {
    id: "definitions",
    title: "Definitions",
    content: (
      <ol>
        <li>
          <strong>&ldquo;Body Corporate&rdquo;</strong> means {COMPANY.name} as a body corporate within the meaning of
          the SPDI Rules.
        </li>
        <li>
          <strong>&ldquo;Data Fiduciary&rdquo;</strong> means {COMPANY.name} in its capacity as the entity that
          determines the purpose and means of processing Your personal data, as defined under the DPDPA.
        </li>
        <li>
          <strong>&ldquo;Data Principal&rdquo;</strong> means the individual user to whom the personal data relates, as
          defined under the DPDPA.
        </li>
        <li>
          <strong>&ldquo;Personal Data&rdquo;</strong> means any data about an individual who is identifiable by or in
          relation to such data.
        </li>
        <li>
          <strong>&ldquo;Personal Information&rdquo;</strong> means any information relating to a natural person which,
          either directly or indirectly, in combination with other information available with the Company, is capable
          of identifying such person.
        </li>
        <li>
          <strong>&ldquo;Sensitive Personal Data or Information (SPDI)&rdquo;</strong> means personal information
          consisting of: passwords; financial information (bank account, credit card, debit card or other payment
          instrument details); physical, physiological and mental health conditions; sexual orientation; medical
          records and history; and biometric information.
        </li>
        <li>
          <strong>&ldquo;Processing&rdquo;</strong> means any wholly or partly automated operation performed on digital
          personal data, including collection, recording, storage, use, sharing, disclosure, erasure or destruction.
        </li>
      </ol>
    ),
  },
  {
    id: "information-we-collect",
    title: "Information we collect",
    content: (
      <>
        <h3>3.1 Information You provide directly</h3>
        <ul>
          <li>
            <strong>Account data:</strong> Your name and mobile number, which We verify with a one-time password
            (&ldquo;OTP&rdquo;) sent by SMS. You may also add an email address, date of birth, WhatsApp number, state
            or region and preferred language. We do not use passwords for customer accounts. Your name and mobile
            number cannot be changed after registration.
          </li>
          <li>
            <strong>Order data:</strong> contact details, billing and shipping addresses (including any saved
            addresses), the products You order, quantities, prices, coupons used and order history. You can also check
            out as a guest, in which case We collect the same contact and delivery details for that order.
          </li>
          <li>
            <strong>Payment information (SPDI):</strong> card, bank account and UPI details are entered only on the
            secure payment page of Our payment gateway partner, ICICI Bank. We never see or store Your card number,
            CVV, net-banking credentials or UPI PIN. We receive only the transaction reference, status, amount and
            payment mode.
          </li>
          <li>
            <strong>Rewards and referrals:</strong> Your reward-point balance and history, gifts redeemed, Your
            referral code and the referrals made with it.
          </li>
          <li>
            <strong>Reviews and ratings:</strong> star ratings, written reviews and any photos or videos You upload.
            Reviews are published on the Website with Your name.
          </li>
          <li>
            <strong>Enquiries and communications:</strong> details You submit through Our contact or distributor
            enquiry forms (such as name, email, phone number, country, city, business name and message), and
            correspondence with Our customer support.
          </li>
          <li>
            <strong>Shopping bag:</strong> while You are signed in, We keep a copy of Your bag so that You can open it on
            another device and, if You have opted in, so that We can remind You about it.
          </li>
          <li>
            <strong>Preferences:</strong> Your wishlist, notification choices (SMS, WhatsApp, email) and the delivery
            pincode You enter on product pages.
          </li>
        </ul>

        <h3>3.2 Information collected automatically</h3>
        <ul>
          <li>
            <strong>Device and technical data:</strong> IP address, device type, operating system, browser type and
            version, language settings and time zone.
          </li>
          <li>
            <strong>Usage data:</strong> pages visited, products viewed, search queries and referring URLs.
          </li>
          <li>
            <strong>Location data:</strong> only approximate location inferred from Your IP address or the pincode You
            enter. The Website does not access Your device&rsquo;s precise (GPS) location.
          </li>
          <li>
            <strong>Log data:</strong> server logs recording access to the Website, including timestamps and actions
            performed.
          </li>
          <li>
            <strong>Browser storage:</strong> the Website stores a small amount of information in Your browser (for
            example, Your shopping bag and sign-in session). See Our <Link href="/cookie-policy">Cookie Policy</Link>.
          </li>
        </ul>

        <h3>3.3 Information from third parties</h3>
        <ul>
          <li>
            <strong>Payment gateway:</strong> transaction confirmation details (excluding card or bank credentials) from
            ICICI Bank.
          </li>
          <li>
            <strong>Referrals:</strong> if someone refers You, We record that You signed up with their referral code. The person who referred You can see Your first name and last initial, when You joined, and whether Your order has earned them points. They never see Your orders, amounts or contact details.
          </li>
          <li>
            <strong>Analytics providers:</strong> if We use analytics tools, aggregated usage statistics from them,
            subject to Your consent as described in Our <Link href="/cookie-policy">Cookie Policy</Link>.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "legal-basis",
    title: "Legal basis for collection and use",
    content: (
      <>
        <p>We collect and process Your personal data on the following lawful grounds:</p>
        <h3>4.1 Under the SPDI Rules, 2011 (currently applicable)</h3>
        <p>
          Collection of SPDI requires Your written consent (including electronic consent) and is permitted only for
          lawful purposes connected with the Company&rsquo;s functions and activities. We collect SPDI only to the
          extent necessary for the purpose for which it is collected.
        </p>
        <h3>4.2 Under the DPDPA, 2023 (to the extent in force)</h3>
        <p>
          The DPDPA was partially brought into force on 13 November 2025; the core obligations relating to processing
          (Sections 3&ndash;17) are scheduled to become effective 18 months from 13 November 2025. Gokaido Sports
          proactively aligns its data practices to ensure readiness. Processing shall be based on:
        </p>
        <ol>
          <li>
            <strong>Consent:</strong> Your free, specific, informed, unconditional and unambiguous consent for the
            processing of Your personal data for specified purposes. You have the right to withdraw consent at any
            time, with the ease of doing so being comparable to the ease with which consent was given.
          </li>
          <li>
            <strong>Certain legitimate uses:</strong> processing necessary for the performance of Our contract with You
            (including order fulfilment, delivery and customer support), compliance with legal obligations, or other
            legitimate uses as specified under Section 7 of the DPDPA.
          </li>
        </ol>
      </>
    ),
  },
  {
    id: "purpose",
    title: "Purpose of collection and use of data",
    content: (
      <>
        <p>We use the information collected for the following purposes:</p>
        <LegalTable
          head={["Purpose", "Description"]}
          rows={[
            ["Order fulfilment", "Processing and fulfilling Your orders, cancellations, returns and deliveries."],
            ["Account management", "Signing You in with an OTP, and maintaining Your account, addresses, wishlist and preferences."],
            ["Payment processing", "Facilitating secure payment transactions, reconciling payments and refunds, and preventing fraudulent transactions."],
            [
              "Order updates",
              "Sending OTPs and order updates (confirmation, shipping, delivery, cancellation, refund) by SMS, WhatsApp and email. You can turn off order updates on any channel in Your account settings; OTPs cannot be turned off.",
            ],
            ["Rewards and referrals", "Calculating Your tier, crediting, releasing and expiring reward points, redeeming gifts and awarding referral points."],
            ["Search", "Returning relevant products for Your searches, including understanding natural-language and Hindi, Marathi or Tamil queries."],
            ["Customer support", "Responding to Your queries, complaints, enquiries and grievances; providing post-purchase support."],
            [
              "Marketing and promotions",
              "Sending You promotional messages, including WhatsApp reminders about items left in Your bag, and news of products, offers or events, only with Your express consent, with an easy opt-out at any time.",
            ],
            ["Website improvement", "Analysing usage patterns and improving the features and functionality of the Website."],
            ["Legal compliance", "Complying with applicable laws, court orders and regulatory requirements, including tax and accounting obligations."],
            ["Security and fraud prevention", "Detecting, investigating and preventing fraudulent activity, misuse or security incidents on the Website."],
            ["Personalisation", "Remembering Your preferences, recent searches and pincode, and tailoring the Website to Your interests."],
          ]}
        />
        <p>
          In accordance with Rule 5(5) of the SPDI Rules, 2011, the information collected shall be used only for the
          purpose for which it has been collected.
        </p>
      </>
    ),
  },
  {
    id: "sharing",
    title: "Disclosure and sharing of data with third parties",
    content: (
      <>
        <p>
          The Company shall not sell, rent or trade Your personal information to any third party for their marketing
          purposes. We may share Your personal data with the following categories of third parties only to the extent
          necessary:
        </p>
        <h3>6.1 Payment gateway</h3>
        <p>
          Payments are processed by ICICI Bank&rsquo;s PCI-DSS compliant payment gateway. When You pay, You are taken
          to ICICI Bank&rsquo;s own secure page and Your payment details go directly to them. ICICI Bank is not
          permitted to use Your payment information for any purpose other than processing the transaction.
        </p>
        <h3>6.2 Logistics and delivery partners</h3>
        <p>
          We share Your name, contact number and delivery address with Our logistics partners and courier agencies for
          the purpose of delivering Your order.
        </p>
        <h3>6.3 Messaging providers</h3>
        <p>
          Your mobile number, email address and order details are shared with Our messaging service providers to
          deliver OTPs, order updates and, if You have opted in, reminders and offers: MSG91 for SMS and email, and Meta
          (WhatsApp Business Platform) for WhatsApp.
        </p>
        <h3>6.4 Cloud, infrastructure and technology providers</h3>
        <p>
          We use cloud hosting, database and storage providers (including Amazon Web Services and MongoDB Atlas) to run
          the Website and store its data, including the photos and videos You upload with reviews. To understand
          natural-language searches We send the text of Your search query (not Your name or contact details) to an AI
          service provider (OpenAI). These providers process data on Our behalf and under Our instructions, under
          contractual obligations of confidentiality.
        </p>
        <h3>6.5 Analytics providers</h3>
        <p>
          If We use third-party analytics tools (such as Google Analytics) to understand how the Website is used, they
          will only be activated with Your consent and may collect aggregated and anonymised usage data. See Our{" "}
          <Link href="/cookie-policy">Cookie Policy</Link>.
        </p>
        <h3>6.6 Embedded content</h3>
        <p>
          Some pages show content embedded from Instagram, YouTube or Vimeo. When such content loads, those services may
          collect data about Your visit under their own privacy policies.
        </p>
        <h3>6.7 Legal and regulatory disclosure</h3>
        <p>
          We may disclose Your personal data to government agencies, law enforcement authorities, courts or other
          public authorities without Your prior consent if required or permitted to do so by applicable law, in the
          interest of prevention, detection, investigation, prosecution or punishment of offences, or for verification
          of identity. Government agencies receiving such data shall not publish or share it further.
        </p>
        <h3>6.8 Business transactions</h3>
        <p>
          In the event of a merger, acquisition, reorganisation or sale of all or part of Our business, Your personal
          data may be transferred to the successor entity, subject to such entity providing equivalent data protection.
        </p>
        <h3>6.9 Disclosure to third parties generally</h3>
        <p>
          Except as set out above, disclosure of SPDI to any third party shall require Your prior permission, unless
          such disclosure has been agreed to in the contract between the Company and You, or where the disclosure is
          necessary for compliance with a legal obligation, in accordance with Rule 6 of the SPDI Rules, 2011.
        </p>
      </>
    ),
  },
  {
    id: "security",
    title: "Data security",
    content: (
      <>
        <p>
          7.1 Gokaido Sports implements appropriate technical, managerial, operational and physical security measures to
          protect Your personal data against unauthorised access, alteration, disclosure or destruction. Our security
          measures include, but are not limited to:
        </p>
        <ul>
          <li>SSL/TLS encryption for all data transmitted between Your device and Our servers;</li>
          <li>Secure payment processing on ICICI Bank&rsquo;s PCI-DSS compliant payment page;</li>
          <li>One-time passwords that are stored only in hashed form and expire after a short time;</li>
          <li>Access controls ensuring that only authorised personnel have access to personal data;</li>
          <li>Regular security audits and vulnerability assessments.</li>
        </ul>
        <p>
          7.2 The Company implements reasonable security practices and procedures in accordance with Rule 8 of the SPDI
          Rules, 2011. We align Our practices with the IS/ISO/IEC 27001 standard on Information Security Management
          Systems, or equivalent internationally recognised standards.
        </p>
        <p>
          7.3 In the event of a personal data breach, We shall notify the Data Protection Board of India (once
          established and operational under the DPDPA) and each affected user in such form and manner as prescribed, in
          accordance with Section 8(6) of the DPDPA, 2023.
        </p>
        <p>
          7.4 Under Section 43A of the IT Act, 2000 (as currently applicable), a body corporate handling SPDI is liable
          to pay compensation if it is negligent in implementing and maintaining reasonable security practices and
          procedures and thereby causes wrongful loss or gain to any person.
        </p>
        <p>
          7.5 Notwithstanding the foregoing, no method of data transmission over the Internet is completely secure.
          While We endeavour to protect Your personal data, We cannot guarantee its absolute security.
        </p>
      </>
    ),
  },
  {
    id: "retention",
    title: "Data retention",
    content: (
      <>
        <p>
          8.1 The Company shall not retain Your personal data for longer than is necessary for the purposes for which it
          was collected or as required by applicable law.
        </p>
        <p>8.2 The following retention periods shall generally apply:</p>
        <LegalTable
          head={["Category of data", "Retention period", "Basis"]}
          rows={[
            ["Account data", "Duration of account + 2 years after deletion", "Contract performance and legal compliance"],
            ["Transaction / order records", "8 years from date of transaction", "Tax and accounting law obligations"],
            ["Payment confirmation data", "8 years from date of transaction", "Legal and accounting obligation"],
            ["Customer support communications and enquiries", "3 years from resolution", "Legal defence and compliance"],
            ["Marketing consent records", "Until consent is withdrawn + 3 years", "Proof of consent"],
            ["Usage and analytics data", "26 months (anonymised)", "Website improvement"],
          ]}
        />
        <p>
          8.3 Under the DPDPA, 2023, personal data shall be erased by the Data Fiduciary upon the Data Principal
          withdrawing consent or as soon as it is reasonable to assume that the specified purpose is no longer being
          served, whichever is earlier, unless retention is required by law.
        </p>
      </>
    ),
  },
  {
    id: "your-rights",
    title: "Your rights as a Data Principal",
    content: (
      <>
        <p>You have the following rights with respect to Your personal data:</p>
        <LegalTable
          head={["Right", "Description", "Legal basis"]}
          rows={[
            [
              "Right to access",
              "Obtain a summary of personal data We hold about You, the processing activities, and the identities of third parties with whom it has been shared.",
              "Section 11, DPDPA 2023; Rule 5(6), SPDI Rules 2011",
            ],
            [
              "Right to correction and completion",
              "Request correction, completion, updating or rectification of inaccurate or incomplete personal data.",
              "Section 12(1) & 12(2), DPDPA 2023",
            ],
            ["Right to erasure", "Request erasure of Your personal data, subject to Our legal obligations to retain certain data.", "Section 12(3), DPDPA 2023"],
            [
              "Right to withdraw consent",
              "Withdraw consent to processing at any time, with the ease of doing so being comparable to the ease of giving consent. Withdrawal does not affect the lawfulness of processing prior to withdrawal.",
              "Section 6(4), DPDPA 2023; Rule 5(7), SPDI Rules 2011",
            ],
            [
              "Right to grievance redressal",
              "Have readily available means of grievance redressal in respect of any act or omission of the Company regarding Your personal data.",
              "Section 13, DPDPA 2023",
            ],
            ["Right to nominate", "Nominate another individual to exercise Your data rights in the event of Your death or incapacity.", "Section 14, DPDPA 2023"],
            ["Right to review data (SPDI)", "Request a review of the SPDI You have provided and seek correction of inaccurate data.", "Rule 5(6), SPDI Rules 2011"],
          ]}
        />
        <p>
          You can update Your email address, date of birth, WhatsApp number, region, language and notification choices
          yourself in the <Link href="/account">My Account</Link> section. Because Your name and mobile number cannot be
          changed after registration, any correction to them, and any other request above, can be made by writing to Us
          at <PrivacyEmail />. We shall respond to Your request within 30 days (or as prescribed by applicable law).
          Before actioning a request for access or erasure, We may need to verify Your identity.
        </p>
        <p>
          Under the DPDPA, 2023, You are also obligated not to impersonate another person while providing personal data,
          not to register false or frivolous grievances, and to furnish only verifiably authentic information when
          exercising rights under the Act.
        </p>
      </>
    ),
  },
  {
    id: "children",
    title: "Children's privacy",
    content: (
      <>
        <p>
          10.1 The Website is not intended for use by individuals under the age of eighteen (18) years
          (&ldquo;children&rdquo;). The Company does not knowingly collect personal data from children without the
          verifiable consent of their parent or legal guardian.
        </p>
        <p>
          10.2 Under Section 9 of the DPDPA, 2023, the Company is prohibited from undertaking processing of personal
          data of children that is likely to cause any detrimental effect on their well-being, and from undertaking
          tracking, behavioural monitoring or targeted advertising directed at children.
        </p>
        <p>
          10.3 If We become aware that We have inadvertently collected personal data from a child without verifiable
          parental consent, We shall take immediate steps to delete such data. If You believe We have collected
          personal data from a child, please contact Us at <PrivacyEmail />.
        </p>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies and browser storage",
    content: (
      <>
        <p>
          11.1 The Website stores a small amount of information in Your browser so that it works properly, for example
          to keep You signed in, keep the items in Your bag and remember Your recent searches. Some embedded content
          (such as Instagram reels and YouTube or Vimeo videos) may set cookies of its own.
        </p>
        <p>
          11.2 On Your first visit You will be presented with a cookie consent banner. You may accept all cookies,
          reject all non-essential cookies, or choose which categories (analytics, marketing) to allow. Non-essential
          cookies are only set after You accept them, and You can change Your choice at any time from &ldquo;Cookie
          Settings&rdquo; at the bottom of every page.
        </p>
        <p>
          11.3 You may also control cookies and browser storage through Your browser settings. Please note that deleting
          or blocking them may sign You out or empty Your bag. Full details are in Our{" "}
          <Link href="/cookie-policy">Cookie Policy</Link>.
        </p>
      </>
    ),
  },
  {
    id: "transfer",
    title: "Transfer of data",
    content: (
      <>
        <p>
          12.1 Your personal data may be transferred to, stored and processed in countries other than India, including
          by cloud infrastructure, AI or analytics providers located abroad, provided that such transfer is necessary
          for the performance of a lawful contract or You have consented to such transfer, and the recipient ensures an
          equivalent level of data protection.
        </p>
        <p>
          12.2 Under Section 16 of the DPDPA, 2023, the Central Government may restrict the transfer of personal data to
          certain countries by notification. The Company shall comply with any such restrictions as and when notified.
        </p>
      </>
    ),
  },
  {
    id: "grievance-officer",
    title: "Grievance Officer (privacy)",
    content: (
      <>
        <p>
          In accordance with Rule 5(9) of the SPDI Rules, 2011, and Section 8(9)&ndash;(10) of the DPDPA, 2023,
          Gokaido Sports has designated a Grievance Officer who shall address discrepancies and grievances of data
          providers with respect to processing of information in a time-bound manner:
        </p>
        <LegalTable
          head={["", "Details"]}
          rows={[
            ["Name", <Pending key="n" value={LEGAL_CONTACT.grievanceOfficer} />],
            ["Designation", "Grievance Officer (Data Privacy)"],
            ["Company", COMPANY.name],
            ["Address", COMPANY.registeredOffice],
            ["Email", <Pending key="e" value={LEGAL_CONTACT.grievanceEmail} kind="email" />],
            ["Phone", <Pending key="p" value={LEGAL_CONTACT.phone} kind="phone" />],
            ["Working hours", <Pending key="h" value={LEGAL_CONTACT.workingHours} />],
          ]}
        />
        <p>
          The Grievance Officer shall acknowledge Your grievance within 48 hours and endeavour to resolve it within one
          (1) month from the date of receipt.
        </p>
      </>
    ),
  },
  {
    id: "penalties",
    title: "Penalties for non-compliance",
    content: (
      <>
        <p>The Company acknowledges the following penalty framework applicable under Indian law:</p>
        <ul>
          <li>
            <strong>Under the IT Act, 2000:</strong> a body corporate negligent in implementing reasonable security
            practices and causing wrongful loss or gain is liable to pay compensation under Section 43A; breach of
            confidentiality and privacy under Section 72 may lead to imprisonment up to 2 years and/or a fine up to
            Rs. 1 lakh.
          </li>
          <li>
            <strong>Under the DPDPA, 2023:</strong> penalties for data breaches may extend to Rs. 250 crore; for failure
            to notify the Board of a data breach, up to Rs. 200 crore; and for other breaches, up to Rs. 50 crore.
          </li>
        </ul>
        <p>The Company is committed to full compliance to avoid any such liability.</p>
      </>
    ),
  },
  {
    id: "dpdpa",
    title: "Compliance with DPDPA, 2023",
    content: (
      <>
        <p>
          15.1 The DPDPA, 2023 received Presidential assent on 11 August 2023 and was brought into force in a phased
          manner. Key provisions relating to the Data Protection Board of India (Sections 18&ndash;43) were notified
          with effect from 13 November 2025. The substantive obligations on Data Fiduciaries (Sections 3&ndash;17) are
          expected to become effective eighteen (18) months from 13 November 2025.
        </p>
        <p>
          15.2 Gokaido Sports proactively commits to full compliance with the DPDPA, 2023 and any rules framed
          thereunder, upon their coming into effect. Our data practices, including notice, consent, purpose limitation,
          data minimisation, security, erasure and grievance redressal, have been aligned with the DPDPA framework.
        </p>
        <p>
          15.3 The DPDPA, 2023 provides, in Section 38, that it shall be in addition to and not in derogation of any
          other law for the time being in force, and shall prevail over other laws to the extent of any conflict.
        </p>
        <p>
          15.4 Where users gave consent for processing before the commencement of the DPDPA, the Company (as Data
          Fiduciary) shall, as soon as reasonably practicable, provide notice to such users informing them of the
          personal data processed, the purpose, and their rights, including the right to withdraw consent and to
          approach the Data Protection Board of India with complaints.
        </p>
      </>
    ),
  },
  {
    id: "third-party-links",
    title: "Links to third-party websites",
    content: (
      <p>
        The Website may contain links to external websites or services operated by third parties, such as WhatsApp,
        Google Maps and Our social media pages. This Policy does not apply to such external sites. The Company is not
        responsible for the privacy practices or content of third-party websites. We encourage You to read the privacy
        policies of any external websites You visit.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to this Privacy Policy",
    content: (
      <p>
        The Company reserves the right to update or amend this Policy at any time. Changes will be posted on this page
        with an updated &ldquo;Last updated&rdquo; date. Where changes are material, We will notify You by SMS, email or
        through a prominent notice on the Website. Your continued use of the Website following the posting of changes
        constitutes Your acceptance of the updated Policy. We encourage You to review this Policy periodically.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact us",
    content: (
      <>
        <p>
          For any questions, concerns or requests relating to this Policy or Our data practices, please contact Us at:
        </p>
        <LegalTable
          head={["", "Details"]}
          rows={[
            ["Company", COMPANY.name],
            ["CIN", COMPANY.cin],
            ["Director", COMPANY.director],
            ["Registered office", COMPANY.registeredOffice],
            ["Privacy / data grievance email", <Pending key="g" value={LEGAL_CONTACT.grievanceEmail} kind="email" />],
            ["Customer support email", <Pending key="s" value={LEGAL_CONTACT.supportEmail} kind="email" />],
            ["Phone", <Pending key="p" value={LEGAL_CONTACT.phone} kind="phone" />],
          ]}
        />
      </>
    ),
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      href="/privacy-policy"
      intro={
        <p className="m-0">
          How {COMPANY.name} collects, uses, shares and protects Your personal data when You shop on the Gokaido
          website.
        </p>
      }
      sections={sections}
    />
  );
}
