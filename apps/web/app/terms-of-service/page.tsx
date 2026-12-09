import type { Metadata } from "next";
import Link from "next/link";
import LegalPage, { type LegalSection, LegalTable, Pending, SupportEmail } from "../components/LegalPage/LegalPage";
import { COMPANY, LEGAL_CONTACT, siteDomain } from "../lib/legal";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "The terms that govern your use of the Gokaido website and your purchases from Gokaido Sports Private Limited.",
  alternates: { canonical: "/terms-of-service" },
};

// Website-only version of the client's "Terms and Conditions of Use for Website & Mobile
// Application" (22-06-2026). Changes from the source: OTP sign-in instead of passwords,
// ICICI Bank PG payment modes (no Cash on Delivery), the website's separate rewards/referral
// programme and coupons, review content, and the app-store clauses dropped.
// Returns (section 13) are the lawyer's 7-day wording, which the client still has to confirm.

const sections: LegalSection[] = [
  {
    id: "acceptance",
    title: "Preamble and acceptance of terms",
    content: (
      <>
        <p>
          This document is published in accordance with the provisions of Rule 3(1) of the Information Technology
          (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, and the requirements of the Consumer
          Protection (E-Commerce) Rules, 2020, requiring the publication of rules, regulations, privacy policy and terms
          and conditions for access or usage of the Website (as defined below).
        </p>
        <p>
          These Terms of Service (&ldquo;Terms&rdquo; or &ldquo;Agreement&rdquo;) govern and regulate the access to and
          use of the e-commerce website at <strong>{siteDomain()}</strong> (the &ldquo;Website&rdquo;), operated and
          managed by {COMPANY.name}, a company incorporated under the Companies Act, 2013, bearing CIN {COMPANY.cin},
          having its registered office at {COMPANY.registeredOffice} (&ldquo;Company&rdquo;, &ldquo;Gokaido
          Sports&rdquo;, &ldquo;We&rdquo;, &ldquo;Us&rdquo; or &ldquo;Our&rdquo;).
        </p>
        <p>
          By accessing, browsing or otherwise using the Website, including the purchase or attempted purchase of any
          Products (as defined below), You (the &ldquo;User&rdquo;, &ldquo;You&rdquo; or &ldquo;Your&rdquo;) signify
          that You have read, understood and agreed to be legally bound by these Terms, Our{" "}
          <Link href="/privacy-policy">Privacy Policy</Link>, Our <Link href="/cookie-policy">Cookie Policy</Link> and
          any other policies, notices or guidelines posted on the Website from time to time.
        </p>
        <p>
          <strong>
            IF YOU DO NOT AGREE TO THESE TERMS, PLEASE DO NOT ACCESS OR USE THE WEBSITE. YOUR CONTINUED USE OF THE
            WEBSITE SHALL BE DEEMED TO CONSTITUTE YOUR UNCONDITIONAL ACCEPTANCE OF THESE TERMS.
          </strong>
        </p>
        <p>
          These Terms constitute a legally binding agreement between You and Gokaido Sports within the meaning of the
          Indian Contract Act, 1872. The Gokaido mobile application is governed by its own terms.
        </p>
      </>
    ),
  },
  {
    id: "definitions",
    title: "Definitions",
    content: (
      <>
        <p>For the purposes of these Terms, the following definitions shall apply:</p>
        <ul>
          <li>
            <strong>&ldquo;Account&rdquo;</strong> means the registered user account created by a User on the Website.
          </li>
          <li>
            <strong>&ldquo;Company&rdquo;</strong> or <strong>&ldquo;Gokaido Sports&rdquo;</strong> means {COMPANY.name}{" "}
            (CIN: {COMPANY.cin}).
          </li>
          <li>
            <strong>&ldquo;Consumer&rdquo;</strong> shall have the meaning assigned to it under Section 2(7) of the
            Consumer Protection Act, 2019.
          </li>
          <li>
            <strong>&ldquo;E-Commerce&rdquo;</strong> means the buying and selling of goods over a digital or electronic
            network, as defined under Section 2(16) of the Consumer Protection Act, 2019.
          </li>
          <li>
            <strong>&ldquo;Website&rdquo;</strong> means the website at {siteDomain()}, in every language in which it
            is offered.
          </li>
          <li>
            <strong>&ldquo;Products&rdquo;</strong> means all martial arts uniforms, equipment, accessories and related
            goods manufactured and sold by Gokaido Sports through the Website.
          </li>
          <li>
            <strong>&ldquo;Services&rdquo;</strong> means all services offered through the Website, including but not
            limited to browsing, ordering, purchasing and receiving Products, and the Gokaido Rewards programme.
          </li>
          <li>
            <strong>&ldquo;User&rdquo;</strong> means any individual or entity who accesses, registers on or transacts
            through the Website, whether signed in or as a guest.
          </li>
          <li>
            <strong>&ldquo;Intellectual Property&rdquo;</strong> means all trademarks, service marks, logos, trade
            names, domain names, patents, copyrights, trade secrets and any other intellectual property rights owned or
            licensed by Gokaido Sports.
          </li>
          <li>
            <strong>&ldquo;Personal Data&rdquo;</strong> shall have the meaning assigned to it under the Digital
            Personal Data Protection Act, 2023.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "eligibility",
    title: "Eligibility and membership",
    content: (
      <>
        <p>
          3.1 Use of and transactions on the Website are available only to persons who can form legally binding
          contracts under the Indian Contract Act, 1872. Persons who are &ldquo;incompetent to contract&rdquo; within the
          meaning of the Indian Contract Act, 1872, including minors (i.e. persons below the age of eighteen [18]
          years), un-discharged insolvents and persons of unsound mind, are not eligible to use the Website
          independently.
        </p>
        <p>
          3.2 If You are a minor (below eighteen [18] years of age), You may only use the Website under the supervision
          and with the express prior consent of a parent or legal guardian who agrees to be bound by these Terms on Your
          behalf.
        </p>
        <p>
          3.3 By registering on the Website, You represent and warrant that You are eighteen (18) years of age or older
          and possess the legal capacity to enter into a binding contract under applicable Indian law.
        </p>
        <p>
          3.4 The Website is for retail customers buying for personal use. Coaches, dojos and wholesale buyers are served
          through the Gokaido mobile application.
        </p>
        <p>
          3.5 The Company reserves the right to terminate any Account and refuse access to the Website, at its sole
          discretion and without prior notice, if it has reason to believe that the eligibility conditions are not
          satisfied.
        </p>
      </>
    ),
  },
  {
    id: "account",
    title: "Account registration and security",
    content: (
      <>
        <p>
          4.1 You may browse and place orders as a guest. To access certain features, such as order history, saved
          addresses, wishlist, reward points and referrals, You must create an Account by providing Your name and a
          valid Indian mobile number, which is verified with a one-time password (&ldquo;OTP&rdquo;) sent by SMS. You
          agree to provide accurate, current and complete information.
        </p>
        <p>
          4.2 Your name and mobile number cannot be changed after registration. Please check them carefully when You
          sign up.
        </p>
        <p>
          4.3 You are solely responsible for the security of the mobile number linked to Your Account and for all
          activities that occur under Your Account. Never share an OTP with anyone; Gokaido Sports will never ask You
          for it.
        </p>
        <p>
          4.4 You agree to immediately notify the Company of any unauthorised use of Your Account or any breach of
          security by writing to <SupportEmail />.
        </p>
        <p>4.5 The Company shall not be liable for any loss or damage arising from Your failure to comply with this security obligation.</p>
        <p>
          4.6 Your Website Account is separate from any account in the Gokaido mobile application. Accounts, order
          history and reward points are not shared between them.
        </p>
        <p>
          4.7 The Company reserves the right to suspend or terminate Your Account without notice if it suspects any
          fraudulent, abusive or illegal activity.
        </p>
      </>
    ),
  },
  {
    id: "use-of-website",
    title: "Browsing and use of the Website",
    content: (
      <>
        <p>
          5.1 The Website and all its contents are the exclusive property of {COMPANY.name}. You are granted a limited,
          non-exclusive, non-transferable and revocable licence to access and use the Website solely for the purpose of
          browsing and purchasing Products for personal use.
        </p>
        <p>
          5.2 You shall not use the Website for any purpose that is unlawful, prohibited by these Terms, or harmful to
          the interests of the Company, other Users or any third party.
        </p>
        <p>5.3 You agree and undertake not to:</p>
        <ol>
          <li>Use any automated tools (robot, spider, scraper, etc.) to access, extract or monitor any portion of the Website;</li>
          <li>Attempt to gain unauthorised access to any part of the Website or its systems;</li>
          <li>Upload or transmit any viruses, malware or harmful content;</li>
          <li>Reverse-engineer, decompile or disassemble any part of the Website;</li>
          <li>Use the Website to impersonate any person or entity;</li>
          <li>Post or transmit any content that is false, inaccurate, misleading, defamatory, obscene or in violation of any applicable law;</li>
          <li>Engage in any action that threatens the unity, integrity, security or sovereignty of India.</li>
        </ol>
        <p>
          5.4 You shall ensure full compliance with the applicable provisions of the Information Technology Act, 2000,
          and all rules, regulations and notifications issued thereunder, as well as all other applicable domestic and
          international laws, including FEMA, GST laws, customs and import regulations, and tax laws.
        </p>
      </>
    ),
  },
  {
    id: "products",
    title: "Product listings and descriptions",
    content: (
      <>
        <p>
          6.1 Gokaido Sports has been a trusted manufacturer and supplier of martial arts uniforms and equipment since
          1975. The Website displays Products manufactured and sold directly by the Company.
        </p>
        <p>
          6.2 The Company endeavours to ensure that all Product descriptions, specifications, dimensions, weights,
          colours, sizes and prices displayed on the Website are accurate. However, in the event of any inadvertent
          error, inaccuracy or omission in the Product information, the Company reserves the right to correct such
          information at any time without prior notice.
        </p>
        <p>
          6.3 Product images displayed on the Website are for illustrative purposes only. Actual Product colours may vary
          due to photographic techniques and individual display settings. Size guides and size suggestions are
          indicative only.
        </p>
        <p>
          6.4 Availability of Products is subject to stock levels. The Company does not guarantee the continuous
          availability of any Product and reserves the right to discontinue or modify any Product without prior notice.
        </p>
        <p>
          6.5 Prices are listed in Indian Rupees (INR) and are inclusive of applicable taxes unless stated otherwise.
          Where a maximum retail price (MRP) is shown struck through, the price payable is the lower selling price
          shown. The Company reserves the right to modify prices at any time without prior notice, provided that the
          price applicable to an order shall be the price displayed at the time of placement of such order.
        </p>
      </>
    ),
  },
  {
    id: "orders",
    title: "Order placement and confirmation",
    content: (
      <>
        <p>
          7.1 <strong>Placement of order:</strong> by clicking the &ldquo;Place Order&rdquo; or equivalent button on the
          Website, You make an offer to purchase the selected Products at the stated price and subject to these Terms.
          The placement of an order does not, by itself, constitute acceptance by the Company. Stock for Your order is
          held while You complete payment and is released if the payment fails.
        </p>
        <p>
          7.2 <strong>Order confirmation:</strong> an order shall be deemed accepted by the Company only upon successful
          payment and the dispatch of an order confirmation to Your registered mobile number (by SMS or WhatsApp) or
          email address. Until such confirmation is dispatched, the Company reserves the right to decline or cancel any
          order for any reason whatsoever, including reasons of unavailability of stock, inaccuracies in pricing or
          suspected fraud.
        </p>
        <p>
          7.3 <strong>Formation of contract:</strong> the contract between You and Gokaido Sports for the purchase of
          Products shall be formed only upon dispatch of the order confirmation, in accordance with the Indian Contract
          Act, 1872.
        </p>
        <p>
          7.4 <strong>Order records:</strong> the Company shall issue an electronic invoice, bill or receipt in
          accordance with Rule 5 of the Consumer Protection (General) Rules, 2020, which shall contain the minimum
          particulars prescribed thereunder, including the name and address of the Company, date of issue, description
          and quantity of goods, applicable taxes and total price. Every order has an order number (for example,
          BOM-261029-0042) that You should quote in any communication about it.
        </p>
        <p>
          7.5 <strong>Consent recording:</strong> the Company shall only record Your consent for the purchase of any
          Product through a clear and affirmative action, and shall not use pre-ticked boxes or other methods of
          automatic consent recording, in compliance with the Consumer Protection (E-Commerce) Rules, 2020.
        </p>
      </>
    ),
  },
  {
    id: "cancellation",
    title: "Order cancellation",
    content: (
      <>
        <p>
          8.1 <strong>Cancellation by User:</strong> You may cancel an order before it has been dispatched through the{" "}
          <Link href="/account">My Orders</Link> section of the Website or by contacting Our customer support at{" "}
          <SupportEmail />. If You have already paid, a full refund will be initiated to the original payment method.
          Once an order has been dispatched it can no longer be cancelled, and Clause 13 (Return, exchange and refund
          policy) applies instead.
        </p>
        <p>
          8.2 <strong>Cancellation by Company:</strong> the Company reserves the right to cancel any order, in whole or
          in part, for reasons including but not limited to: (a) unavailability of stock; (b) inaccuracies in pricing or
          product information; (c) non-receipt or failure of payment; (d) suspected fraud or misrepresentation; or (e)
          any force majeure event. In the event of cancellation by the Company, a full refund of any amount paid shall
          be processed within seven (7) business days to the original payment method.
        </p>
        <p>
          8.3 Cancelling an order also reverses any reward points or coupon benefit linked to it, as described in
          Clauses 11 and 12.
        </p>
      </>
    ),
  },
  {
    id: "payment",
    title: "Payment terms",
    content: (
      <>
        <p>
          9.1 <strong>Accepted payment modes:</strong> the Website accepts payment by credit card, debit card, net
          banking and Unified Payments Interface (UPI), and such other methods as are shown on the payment page from
          time to time. Cash on Delivery is not available.
        </p>
        <p>
          9.2 <strong>Payment gateway:</strong> all payments are processed by ICICI Bank&rsquo;s PCI-DSS compliant
          payment gateway. When You place an order You are taken to ICICI Bank&rsquo;s own secure payment page. The
          Company does not collect, store or process Your card, bank or UPI credentials; all such data is handled by the
          payment gateway under its own privacy policy and security standards.
        </p>
        <p>
          9.3 <strong>Payment security:</strong> You understand that all payment transactions are subject to the
          security measures implemented by the payment gateway. All online bank transfers and card transactions on the
          Website are also governed by the terms and conditions agreed between You and the respective issuing bank or
          payment instrument company.
        </p>
        <p>
          9.4 <strong>EMI and bank offers:</strong> any Equated Monthly Instalment (EMI) scheme or bank offer available
          on the payment page is provided in association with the respective bank or financial institution, and the
          terms thereof shall be governed by the terms between You and such bank or institution. The Company is not
          liable for any issue arising from such arrangements.
        </p>
        <p>
          9.5 <strong>Failed transactions:</strong> if a payment fails, You may retry it from the{" "}
          <Link href="/account">My Orders</Link> section. In the event of an amount being deducted without order
          confirmation, the Company shall endeavour to ensure a refund to the original payment source within seven (7)
          to ten (10) business days, subject to confirmation from the payment gateway.
        </p>
        <p>
          9.6 <strong>Compliance:</strong> all payment transactions shall comply with the applicable provisions of the
          Information Technology Act, 2000, FEMA, the Prevention of Money Laundering Act, 2002, and all applicable RBI
          guidelines and regulations.
        </p>
      </>
    ),
  },
  {
    id: "shipping",
    title: "Shipping and delivery",
    content: (
      <>
        <p>
          10.1 The Company delivers Products across India, subject to serviceability of the delivery pincode.
          International deliveries, if offered, shall be subject to additional terms, applicable customs duties and
          import regulations of the destination country.
        </p>
        <p>
          10.2 Estimated delivery timelines are shown on the product page for the pincode You enter and at the time of
          order placement. These are estimates and are not guaranteed. Delivery timelines may be affected by factors
          including location, public holidays, courier capacity and force majeure events.
        </p>
        <p>
          10.3 Risk of loss and title to Products shall pass to You upon delivery of the Products to You or Your
          designated delivery address.
        </p>
        <p>10.4 In the event of non-delivery within the estimated period, You may contact Our customer support for assistance.</p>
        <p>
          10.5 For the avoidance of doubt, delivery shall be deemed complete upon the Products being delivered to the
          designated delivery address, regardless of whether You personally accept the delivery.
        </p>
      </>
    ),
  },
  {
    id: "rewards",
    title: "Gokaido Rewards and Refer & Earn",
    content: (
      <>
        <p>
          11.1 <strong>Who can join:</strong> registered retail customers of the Website are members of Gokaido Rewards
          automatically. The Website&rsquo;s programme is separate from the one in the Gokaido mobile application;
          points and tiers are not shared or transferable between them.
        </p>
        <p>
          11.2 <strong>Tiers and earning:</strong> Your tier is based on the value of Your eligible purchases over the
          last 365 days. Eligible value is the amount paid for Products after coupon discounts, on paid orders that have
          not been cancelled or refunded. Points are earned in proportion to eligible value at the tier You hold before
          the order:
        </p>
        <LegalTable
          head={["Tier", "Eligible purchases (last 365 days)", "Points earned"]}
          rows={[
            ["Prime", "Up to ₹50,000", "50 points per ₹1,000"],
            ["Elite", "₹50,001 to ₹2,00,000", "75 points per ₹1,000"],
            ["Gold", "Above ₹2,00,000", "100 points per ₹1,000"],
          ]}
        />
        <p>
          11.3 <strong>When points can be used:</strong> points are credited as pending when Your payment succeeds, and
          become available to use once the order is shipped.
        </p>
        <p>
          11.4 <strong>Expiry:</strong> points expire one (1) year after the purchase that earned them. When You redeem,
          the points closest to expiry are used first.
        </p>
        <p>
          11.5 <strong>Redemption:</strong> points can be redeemed only for free gift Products offered on the Website,
          at one point per ₹1 of the gift&rsquo;s price, added to an order containing at least one paid Product. Points
          cannot be used to reduce the price of an order, have no cash value, and cannot be exchanged for cash,
          transferred or sold. Some gifts may be limited to certain tiers.
        </p>
        <p>
          11.6 <strong>Cancellations:</strong> if an order is cancelled or refunded, pending points from that order are
          voided, and any of its points that had become available and that You have not yet used are withdrawn. Points
          You redeemed for a gift in an order that is cancelled, or whose payment fails, are returned to You with their
          original expiry date.
        </p>
        <p>
          11.7 <strong>Refer &amp; Earn:</strong> share Your referral code with friends. When a friend registers with
          Your code and pays for an order with an eligible value above ₹2,000, You earn 20 points, which become
          available once that order is shipped. If the qualifying order is cancelled, the referral award is reversed.
          Self-referrals and referrals made through fake or duplicate accounts are not eligible.
        </p>
        <p>
          11.8 The Company may modify, suspend or end the programme, or withhold or reverse points obtained through
          fraud, abuse or error, with notice on the Website. Points already earned will be honoured until their expiry
          unless obtained through fraud, abuse or error.
        </p>
      </>
    ),
  },
  {
    id: "coupons",
    title: "Coupons and promotions",
    content: (
      <p>
        Coupon codes and promotional offers are subject to the conditions shown with them, including validity dates,
        minimum order values and usage limits. Unless stated otherwise, only one coupon can be applied to an order,
        coupons cannot be exchanged for cash, and a coupon used on an order that is cancelled may not be reinstated. The
        Company may withdraw or modify any offer, and may cancel orders placed through misuse of an offer.
      </p>
    ),
  },
  {
    id: "returns",
    title: "Return, exchange and refund policy",
    content: (
      <>
        <p>
          13.1 <strong>Returns and exchanges:</strong> the Company accepts returns and exchanges under the following
          conditions:
        </p>
        <ol>
          <li>The return/exchange request is raised within seven (7) days of delivery of the Product;</li>
          <li>
            The Product is in its original, unused, unwashed, unaltered and undamaged condition with all original
            packaging, tags and labels intact;
          </li>
          <li>The Product is not a customised or personalised item (which is non-returnable unless defective);</li>
          <li>
            The Product was not purchased as part of a final sale or clearance promotion explicitly marked as
            non-returnable, and was not received as a free reward gift.
          </li>
        </ol>
        <p>
          13.2 <strong>Defective or damaged Products:</strong> in the event that You receive a Product that is
          defective, damaged in transit or materially different from its description on the Website, You shall be
          entitled to a full replacement or refund, as per Your preference. You must notify the Company within 48 hours
          of delivery by emailing <SupportEmail /> with Your order number and photographs of the damage or defect.
        </p>
        <p>
          13.3 <strong>Refund process:</strong> upon approval of a valid return request, refunds shall be processed to
          the original payment method within 7&ndash;10 business days.
        </p>
        <p>
          13.4 <strong>Consumer rights:</strong> these provisions are without prejudice to Your statutory rights under
          the Consumer Protection Act, 2019, including the right to seek redressal for defects in goods.
        </p>
      </>
    ),
  },
  {
    id: "reviews",
    title: "Reviews and user content",
    content: (
      <>
        <p>
          14.1 You may post ratings and reviews, including photos and videos, of Products. Reviews of Products You have
          bought on the Website may be marked as a verified purchase.
        </p>
        <p>
          14.2 Your content must be Your own, honest and based on Your genuine experience, and must comply with Clause
          5.3. By posting it, You grant the Company a non-exclusive, royalty-free, worldwide licence to display,
          reproduce and use it, with Your name, on the Website and in connection with Gokaido Products.
        </p>
        <p>
          14.3 Reviews are moderated before they are published. The Company may decline or remove any content that
          breaches these Terms.
        </p>
      </>
    ),
  },
  {
    id: "intellectual-property",
    title: "Intellectual property rights",
    content: (
      <>
        <p>
          15.1 The Website, including all its content (text, graphics, logos, icons, photographs, audio and video clips,
          product images, design, source code, software and all other material), is the exclusive property of{" "}
          {COMPANY.name} and is protected by applicable Indian and international intellectual property laws, including
          the Copyright Act, 1957, the Trade Marks Act, 1999 and the Patents Act, 1970.
        </p>
        <p>
          15.2 The trade name &ldquo;GOKAIDO&rdquo; and all associated logos, marks and brands used on the Website are
          the trademarks, registered or otherwise, of {COMPANY.name}. Nothing on the Website shall be construed as
          granting any licence or right to use any trademark, service mark or logo without the prior written consent of
          the Company.
        </p>
        <p>
          15.3 You shall not copy, reproduce, republish, upload, post, publicly display, encode, translate, transmit or
          distribute any content from the Website for any commercial purpose without the express prior written consent
          of the Company.
        </p>
        <p>
          15.4 Limited personal and non-commercial use of the Website&rsquo;s content is permitted, provided that all
          copyright and proprietary notices are retained.
        </p>
        <p>
          15.5 Any unauthorised use or infringement of the Company&rsquo;s intellectual property rights shall render the
          User liable to civil and criminal penalties under applicable Indian law.
        </p>
      </>
    ),
  },
  {
    id: "liability",
    title: "Disclaimers and limitation of liability",
    content: (
      <>
        <p>
          16.1 The Website and the Services are provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo;
          basis. The Company makes no warranty or representation, express or implied, including but not limited to
          warranties of merchantability, fitness for a particular purpose or non-infringement.
        </p>
        <p>
          16.2 The Company shall not be liable for any indirect, incidental, special, consequential or punitive damages
          arising out of or in connection with Your use of the Website or the purchase of Products, including but not
          limited to loss of data, loss of profits or business interruption, even if advised of the possibility of such
          damages.
        </p>
        <p>
          16.3 The Company&rsquo;s aggregate liability to You for any claim arising out of or related to these Terms or
          the Website shall not exceed the total amount paid by You for the specific order giving rise to such claim.
        </p>
        <p>
          16.4 The Company shall not be responsible for any content posted by third parties on the Website, including
          user reviews or ratings.
        </p>
        <p>
          16.5 External links on the Website, if any, are provided for convenience only and do not constitute
          endorsement of the linked websites. The Company is not responsible for the content or policies of external
          websites.
        </p>
      </>
    ),
  },
  {
    id: "indemnification",
    title: "Indemnification",
    content: (
      <p>
        You agree to indemnify, defend and hold harmless {COMPANY.name}, its directors (including Director{" "}
        {COMPANY.director}), officers, employees, agents and affiliates from and against any and all claims, demands,
        losses, liabilities, damages and expenses (including reasonable legal fees) arising out of or related to: (a)
        Your use of or access to the Website; (b) Your violation of these Terms; (c) Your violation of any applicable
        law or regulation; (d) Your infringement of any intellectual property or other rights of any third party; or (e)
        any content submitted, posted or transmitted by You through the Website.
      </p>
    ),
  },
  {
    id: "grievance",
    title: "Consumer grievance redressal",
    content: (
      <>
        <p>
          18.1 <strong>Grievance Officer:</strong> in accordance with the Consumer Protection Act, 2019, the Consumer
          Protection (E-Commerce) Rules, 2020, and Rule 3(2) of the Information Technology (Intermediary Guidelines and
          Digital Media Ethics Code) Rules, 2021, the Company hereby designates the following person as the Grievance
          Officer:
        </p>
        <LegalTable
          head={["", "Details"]}
          rows={[
            ["Name", <Pending key="n" value={LEGAL_CONTACT.grievanceOfficer} />],
            ["Designation", "Grievance Officer"],
            ["Company", COMPANY.name],
            ["Address", COMPANY.registeredOffice],
            ["Email", <Pending key="e" value={LEGAL_CONTACT.grievanceEmail} kind="email" />],
            ["Phone", <Pending key="p" value={LEGAL_CONTACT.phone} kind="phone" />],
            ["Working hours", <Pending key="h" value={LEGAL_CONTACT.workingHours} />],
          ]}
        />
        <p>
          18.2 The Grievance Officer shall acknowledge any grievance within 48 hours and endeavour to resolve the same
          within one (1) month from the date of receipt, in accordance with Rule 5(9) of the SPDI Rules, 2011.
        </p>
        <p>
          18.3 <strong>Consumer disputes redressal:</strong> without prejudice to Your right to approach the
          Company&rsquo;s Grievance Officer, You may also approach the appropriate Consumer Disputes Redressal Commission
          under the Consumer Protection Act, 2019, at the District, State or National level, depending on the value of
          the claim.
        </p>
      </>
    ),
  },
  {
    id: "disputes",
    title: "Dispute resolution",
    content: (
      <>
        <p>
          19.1 <strong>Amicable resolution:</strong> in the event of any dispute, controversy or claim arising out of or
          relating to these Terms, or the breach, termination or validity thereof, the parties shall first attempt to
          resolve such dispute amicably through good-faith negotiation within thirty (30) days of a written notice of
          dispute.
        </p>
        <p>
          19.2 <strong>Arbitration:</strong> if the dispute cannot be resolved amicably within the aforesaid period,
          either party may refer the dispute to binding arbitration under the Arbitration and Conciliation Act, 1996 (as
          amended). The arbitration shall be conducted by a sole arbitrator mutually appointed by the parties or, in the
          event of failure to agree, appointed by the competent court. The seat of arbitration shall be Mumbai,
          Maharashtra. The arbitration shall be conducted in the English language.
        </p>
        <p>
          19.3 <strong>Consumer rights preserved:</strong> nothing in this Clause 19 shall prejudice or restrict Your
          statutory rights as a Consumer under the Consumer Protection Act, 2019, to approach the appropriate Consumer
          Disputes Redressal Commission.
        </p>
      </>
    ),
  },
  {
    id: "governing-law",
    title: "Governing law and jurisdiction",
    content: (
      <>
        <p>
          20.1 These Terms shall be governed by and construed in accordance with the laws of the Republic of India,
          without regard to its conflict of law provisions.
        </p>
        <p>
          20.2 Subject to Clause 19 (Dispute resolution), the courts at Mumbai, Maharashtra, India shall have exclusive
          jurisdiction over any dispute arising out of or in connection with these Terms or the use of the Website.
        </p>
        <p>
          20.3 The Website is intended for use within the Republic of India. The Company makes no representation that
          the Products or Services are available or appropriate for use in other jurisdictions. Users accessing the
          Website from outside India do so at their own risk and are responsible for compliance with all applicable
          local laws.
        </p>
        <p>
          20.4 Where these Terms are made available in Hindi, Marathi or Tamil, the English version shall prevail in
          the event of any inconsistency.
        </p>
      </>
    ),
  },
  {
    id: "force-majeure",
    title: "Force majeure",
    content: (
      <p>
        The Company shall not be liable for any failure or delay in the performance of its obligations under these Terms
        caused by circumstances beyond its reasonable control, including but not limited to acts of God, natural
        disasters, war, civil disturbance, government actions, epidemics, pandemics, strikes, power failures, or failure
        of third-party infrastructure or service providers.
      </p>
    ),
  },
  {
    id: "amendments",
    title: "Amendments",
    content: (
      <p>
        The Company reserves the right to revise, update, supplement or otherwise modify these Terms at any time, with
        or without prior notice, to reflect changes in applicable law, business practices or the features of the
        Website. The revised Terms shall be posted on this page with an updated &ldquo;Last updated&rdquo; date and shall
        take effect immediately upon posting. Your continued use of the Website following the posting of revised Terms shall constitute Your
        acceptance of such revisions. It is Your responsibility to periodically review these Terms.
      </p>
    ),
  },
  {
    id: "severability",
    title: "Severability",
    content: (
      <p>
        If any provision of these Terms is held to be invalid, unlawful or unenforceable by a court of competent
        jurisdiction, such provision shall be severed from the remainder of the Terms, which shall continue in full force
        and effect.
      </p>
    ),
  },
  {
    id: "entire-agreement",
    title: "Entire agreement",
    content: (
      <p>
        These Terms, together with the Privacy Policy, the Cookie Policy and any other policies posted on the Website,
        constitute the entire agreement between You and Gokaido Sports with respect to the subject matter hereof, and
        supersede all prior agreements, understandings, representations or warranties between the parties.
      </p>
    ),
  },
  {
    id: "waiver",
    title: "Waiver",
    content: (
      <p>
        The failure of the Company to exercise or enforce any right or provision of these Terms shall not constitute a
        waiver of such right or provision.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact information",
    content: (
      <LegalTable
        head={["", "Details"]}
        rows={[
          ["Company", COMPANY.name],
          ["CIN", COMPANY.cin],
          ["Director", COMPANY.director],
          ["Registered office", COMPANY.registeredOffice],
          ["Customer support email", <Pending key="s" value={LEGAL_CONTACT.supportEmail} kind="email" />],
          ["Grievance email", <Pending key="g" value={LEGAL_CONTACT.grievanceEmail} kind="email" />],
          ["Phone", <Pending key="p" value={LEGAL_CONTACT.phone} kind="phone" />],
        ]}
      />
    ),
  },
];

export default function TermsOfServicePage() {
  return (
    <LegalPage
      title="Terms of Service"
      href="/terms-of-service"
      intro={
        <p className="m-0">
          The terms that govern Your use of the Gokaido website and Your purchases from {COMPANY.name}. Please read
          them carefully before placing an order.
        </p>
      }
      sections={sections}
    />
  );
}
