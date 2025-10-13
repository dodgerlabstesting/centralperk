'use client';

import { useRouter } from 'next/navigation';

export default function PrivacyPolicy() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 to-white">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white shadow-sm">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center">
            <button
              onClick={() => router.back()}
              className="w-10 h-10 bg-[#7e0bb1] rounded-full flex items-center justify-center text-white hover:bg-[#6a0996] transition-colors shadow-md"
              aria-label="Go back"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <h1 className="ml-4 text-xl sm:text-2xl font-bold text-gray-900">Privacy Policy</h1>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-20">
        <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8 space-y-8">
          
          {/* Privacy Section 1: Introduction */}
          <section className="space-y-4">
            <div className="flex items-start">
              <div className="flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 bg-[#7e0bb1] rounded-full flex items-center justify-center text-white font-bold text-sm sm:text-base mr-3 sm:mr-4 mt-1">
                1
              </div>
              <div className="flex-1">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-3">
                  Introduction
                </h2>
                <div className="space-y-3 text-sm sm:text-base text-gray-700">
                  <p>
                    This Privacy Policy (&quot;Policy&quot;) explains how <span className="font-semibold">Central Perk Café</span> (&quot;we&quot;, &quot;our&quot;, &quot;us&quot;) collects, uses, discloses, and protects your personal information when you use our website, mobile site, or any related online services (collectively referred to as the &quot;Platform&quot;).
                  </p>
                  <p>
                    By accessing or using our Platform, you agree to the collection and use of your information in accordance with this Policy. If you do not agree, please refrain from using our Platform or services.
                  </p>
                  <p>
                    This Policy is published in compliance with the <span className="font-semibold">Information Technology Act, 2000</span> and the <span className="font-semibold">Information Technology (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011</span>.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Divider */}
          <div className="border-t border-gray-200"></div>

          {/* Privacy Section 2: Information We Collect */}
          <section className="space-y-4">
            <div className="flex items-start">
              <div className="flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 bg-[#7e0bb1] rounded-full flex items-center justify-center text-white font-bold text-sm sm:text-base mr-3 sm:mr-4 mt-1">
                2
              </div>
              <div className="flex-1">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-3">
                  Information We Collect
                </h2>
                <p className="text-sm sm:text-base text-gray-700 mb-3">
                  We collect the following types of information to provide and improve our services:
                </p>
                <ul className="space-y-3 text-sm sm:text-base text-gray-700">
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1 font-bold">•</span>
                    <div>
                      <span className="font-semibold">Account Information:</span> Details you voluntarily provide, such as your name, email address, contact number, and other registration details.
                    </div>
                  </li>
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1 font-bold">•</span>
                    <div>
                      <span className="font-semibold">Order and Payment Details:</span> Information related to food orders and payment transactions (processed through third-party payment gateways).
                    </div>
                  </li>
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1 font-bold">•</span>
                    <div>
                      <span className="font-semibold">Usage Information:</span> Technical data such as your device type, browser, operating system, IP address, and interaction patterns on our Platform.
                    </div>
                  </li>
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1 font-bold">•</span>
                    <div>
                      <span className="font-semibold">Communication Data:</span> Feedback, messages, or inquiries submitted through contact forms or email.
                    </div>
                  </li>
                </ul>
                <p className="text-sm sm:text-base text-gray-700 mt-3 font-semibold">
                  We do not collect or store sensitive personal data such as credit/debit card numbers on our servers. All payment details are securely processed by authorized third-party providers.
                </p>
              </div>
            </div>
          </section>

          {/* Divider */}
          <div className="border-t border-gray-200"></div>

          {/* Privacy Section 3: How We Use Your Information */}
          <section className="space-y-4">
            <div className="flex items-start">
              <div className="flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 bg-[#7e0bb1] rounded-full flex items-center justify-center text-white font-bold text-sm sm:text-base mr-3 sm:mr-4 mt-1">
                3
              </div>
              <div className="flex-1">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-3">
                  How We Use Your Information
                </h2>
                <p className="text-sm sm:text-base text-gray-700 mb-3">
                  We use the information collected for the following purposes:
                </p>
                <ul className="space-y-3 text-sm sm:text-base text-gray-700">
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span>To process and fulfill orders placed through our Platform.</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span>To operate, maintain, and improve website functionality and performance.</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span>To personalize your user experience and provide effective customer support.</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span>To ensure security, detect fraudulent activities, and prevent abuse.</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span>To comply with applicable legal and regulatory obligations.</span>
                  </li>
                </ul>
                <p className="text-sm sm:text-base text-gray-700 mt-3 font-semibold">
                  We do not sell, rent, or trade your personal information to any third party for marketing purposes.
                </p>
              </div>
            </div>
          </section>

          {/* Divider */}
          <div className="border-t border-gray-200"></div>

          {/* Privacy Section 4: Cookies and Similar Technologies */}
          <section className="space-y-4">
            <div className="flex items-start">
              <div className="flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 bg-[#7e0bb1] rounded-full flex items-center justify-center text-white font-bold text-sm sm:text-base mr-3 sm:mr-4 mt-1">
                4
              </div>
              <div className="flex-1">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-3">
                  Cookies and Similar Technologies
                </h2>
                <div className="space-y-3 text-sm sm:text-base text-gray-700">
                  <p>
                    Our Platform uses cookies and similar technologies to enhance user experience, enable core functionality, and analyze website usage.
                  </p>
                  <p>
                    You may manage or disable cookies through your browser settings. However, please note that some features of the Platform may not function properly if cookies are disabled.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Divider */}
          <div className="border-t border-gray-200"></div>

          {/* Privacy Section 5: Payments and Refunds */}
          <section className="space-y-4">
            <div className="flex items-start">
              <div className="flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 bg-[#7e0bb1] rounded-full flex items-center justify-center text-white font-bold text-sm sm:text-base mr-3 sm:mr-4 mt-1">
                5
              </div>
              <div className="flex-1">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-3">
                  Payments and Refunds
                </h2>
                <ul className="space-y-3 text-sm sm:text-base text-gray-700">
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span>All payments, if applicable, are processed through secure third-party payment gateways.</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span>We do not store your complete payment card information.</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span className="font-semibold">No refunds will be issued for any payments, including those made by mistake.</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span>In case of a payment failure with an amount debited, the credited amount will be automatically reversed within 6–7 working days, subject to your bank&apos;s processing timeline.</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span>For any billing concerns, please contact us using the details provided in the Contact Information section below.</span>
                  </li>
                </ul>
              </div>
            </div>
          </section>

          {/* Divider */}
          <div className="border-t border-gray-200"></div>

          {/* Privacy Section 6: Data Retention */}
          <section className="space-y-4">
            <div className="flex items-start">
              <div className="flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 bg-[#7e0bb1] rounded-full flex items-center justify-center text-white font-bold text-sm sm:text-base mr-3 sm:mr-4 mt-1">
                6
              </div>
              <div className="flex-1">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-3">
                  Data Retention
                </h2>
                <p className="text-sm sm:text-base text-gray-700 mb-3">
                  We retain your information for as long as necessary to:
                </p>
                <ul className="space-y-3 text-sm sm:text-base text-gray-700">
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span>Provide the requested services,</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span>Comply with legal obligations,</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span>Resolve disputes, and</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span>Enforce our agreements.</span>
                  </li>
                </ul>
                <p className="text-sm sm:text-base text-gray-700 mt-3">
                  Once information is no longer required, it is securely deleted or anonymized in accordance with applicable data protection laws.
                </p>
              </div>
            </div>
          </section>

          {/* Divider */}
          <div className="border-t border-gray-200"></div>

          {/* Privacy Section 7: Your Rights */}
          <section className="space-y-4">
            <div className="flex items-start">
              <div className="flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 bg-[#7e0bb1] rounded-full flex items-center justify-center text-white font-bold text-sm sm:text-base mr-3 sm:mr-4 mt-1">
                7
              </div>
              <div className="flex-1">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-3">
                  Your Rights
                </h2>
                <p className="text-sm sm:text-base text-gray-700 mb-3">
                  Depending on your location and applicable laws, you may have the following rights:
                </p>
                <ul className="space-y-3 text-sm sm:text-base text-gray-700">
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span>To access, correct, or delete your personal information.</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span>To withdraw consent for processing (where applicable).</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span>To request a copy of the information we hold about you.</span>
                  </li>
                </ul>
                <p className="text-sm sm:text-base text-gray-700 mt-3">
                  To exercise these rights, please reach out to us using the contact information below. We may need to verify your identity before processing your request.
                </p>
              </div>
            </div>
          </section>

          {/* Divider */}
          <div className="border-t border-gray-200"></div>

          {/* Privacy Section 8: Children's Privacy */}
          <section className="space-y-4">
            <div className="flex items-start">
              <div className="flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 bg-[#7e0bb1] rounded-full flex items-center justify-center text-white font-bold text-sm sm:text-base mr-3 sm:mr-4 mt-1">
                8
              </div>
              <div className="flex-1">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-3">
                  Children&apos;s Privacy
                </h2>
                <div className="space-y-3 text-sm sm:text-base text-gray-700">
                  <p>
                    Our services are not intended for individuals under the age of 13.
                  </p>
                  <p>
                    We do not knowingly collect or process personal information from children under 13 years of age. If you believe that a child has provided us personal data, please contact us immediately, and we will delete such data from our systems.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Divider */}
          <div className="border-t border-gray-200"></div>

          {/* Privacy Section 9: Data Security */}
          <section className="space-y-4">
            <div className="flex items-start">
              <div className="flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 bg-[#7e0bb1] rounded-full flex items-center justify-center text-white font-bold text-sm sm:text-base mr-3 sm:mr-4 mt-1">
                9
              </div>
              <div className="flex-1">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-3">
                  Data Security
                </h2>
                <div className="space-y-3 text-sm sm:text-base text-gray-700">
                  <p>
                    We implement appropriate technical and organizational measures to safeguard your information against unauthorized access, alteration, disclosure, or destruction.
                  </p>
                  <p>
                    While we strive to protect your data, no system can be guaranteed to be completely secure.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Divider */}
          <div className="border-t border-gray-200"></div>

          {/* Privacy Section 10: Changes to This Policy */}
          <section className="space-y-4">
            <div className="flex items-start">
              <div className="flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 bg-[#7e0bb1] rounded-full flex items-center justify-center text-white font-bold text-sm sm:text-base mr-3 sm:mr-4 mt-1">
                10
              </div>
              <div className="flex-1">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-3">
                  Changes to This Policy
                </h2>
                <div className="space-y-3 text-sm sm:text-base text-gray-700">
                  <p>
                    We may update this Privacy Policy periodically to reflect changes in our practices or legal requirements.
                  </p>
                  <p>
                    Updated versions will be posted on this page with a revised &quot;Effective Date&quot;. Continued use of our Platform after such updates signifies your acceptance of the revised Policy.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Divider */}
          <div className="border-t border-gray-200"></div>

          {/* Privacy Section 11: Contact Information */}
          <section className="space-y-4">
            <div className="flex items-start">
              <div className="flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 bg-[#7e0bb1] rounded-full flex items-center justify-center text-white font-bold text-sm sm:text-base mr-3 sm:mr-4 mt-1">
                11
              </div>
              <div className="flex-1">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-3">
                  Contact Information
                </h2>
                <p className="text-sm sm:text-base text-gray-700 mb-4">
                  For any questions, concerns, or requests regarding this Privacy Policy, please contact us at:
                </p>
                <div className="bg-purple-50 rounded-xl p-4 space-y-3">
                  <p className="font-semibold text-gray-900">Central Perk Café</p>
                  <div className="flex items-start">
                    <svg className="w-5 h-5 text-[#7e0bb1] mr-3 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                    <div>
                      <p className="text-xs sm:text-sm text-gray-600 mb-1">Phone</p>
                      <a href="tel:+916385843767" className="text-sm sm:text-base font-semibold text-[#7e0bb1] hover:underline">
                        +91 63858 43767
                      </a>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <svg className="w-5 h-5 text-[#7e0bb1] mr-3 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    <div>
                      <p className="text-xs sm:text-sm text-gray-600 mb-1">Email</p>
                      <a href="mailto:ecell@snuchennai.edu.in" className="text-sm sm:text-base font-semibold text-[#7e0bb1] hover:underline break-all">
                        ecell@snuchennai.edu.in
                      </a>
                    </div>
                  </div>
                </div>
                <p className="text-sm text-gray-600 mt-4 italic">
                  We will respond to your concerns during regular business hours.
                </p>
              </div>
            </div>
          </section>

          {/* Footer Note */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <p className="text-xs sm:text-sm text-center text-gray-500">
              Last updated: October 13, 2025
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
