'use client';

import { useRouter } from 'next/navigation';

export default function TermsAndConditions() {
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
            <h1 className="ml-4 text-xl sm:text-2xl font-bold text-gray-900">Terms and Conditions</h1>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-20">
        <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8 space-y-8">
          
          {/* Section 1 */}
          <section className="space-y-4">
            <div className="flex items-start">
              <div className="flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 bg-[#7e0bb1] rounded-full flex items-center justify-center text-white font-bold text-sm sm:text-base mr-3 sm:mr-4 mt-1">
                1
              </div>
              <div className="flex-1">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-3">
                  Shipping and Pickup Policy
                </h2>
                <ul className="space-y-3 text-sm sm:text-base text-gray-700">
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span>All orders placed through the website must be collected directly from the café counter.</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span>Home delivery or personal delivery services are not available at this time.</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span>Customers will receive a confirmation message once their order is ready for pickup. Please present the order confirmation at the counter to collect your items.</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span>The café shall not be held responsible for any delays in pickup or unclaimed orders beyond the designated collection period.</span>
                  </li>
                </ul>
              </div>
            </div>
          </section>

          {/* Divider */}
          <div className="border-t border-gray-200"></div>

          {/* Section 2 */}
          <section className="space-y-4">
            <div className="flex items-start">
              <div className="flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 bg-[#7e0bb1] rounded-full flex items-center justify-center text-white font-bold text-sm sm:text-base mr-3 sm:mr-4 mt-1">
                2
              </div>
              <div className="flex-1">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-3">
                  Return and Refund Policy
                </h2>
                <ul className="space-y-3 text-sm sm:text-base text-gray-700">
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span>In the event that a food item is undercooked, improperly prepared, or does not meet quality standards, customers may raise the issue with the on-duty staff immediately.</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span>Upon verification, a replacement will be provided.</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span className="font-semibold">No monetary refunds will be issued for food or beverage items.</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span>If a payment failure occurs but the amount is debited from your account, the credited amount will be automatically reversed within 6–7 working days, depending on your bank's processing timeline.</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span>The café is not liable for any delays caused by banking institutions or payment gateways.</span>
                  </li>
                </ul>
              </div>
            </div>
          </section>

          {/* Divider */}
          <div className="border-t border-gray-200"></div>

          {/* Section 3 */}
          <section className="space-y-4">
            <div className="flex items-start">
              <div className="flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 bg-[#7e0bb1] rounded-full flex items-center justify-center text-white font-bold text-sm sm:text-base mr-3 sm:mr-4 mt-1">
                3
              </div>
              <div className="flex-1">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-3">
                  Contact Information
                </h2>
                <p className="text-sm sm:text-base text-gray-700 mb-4">
                  For any queries, concerns, or feedback, please contact us at:
                </p>
                <div className="bg-purple-50 rounded-xl p-4 space-y-3">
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
                  Our team will strive to address your concern at the earliest possible time during business hours.
                </p>
              </div>
            </div>
          </section>

          {/* Divider */}
          <div className="border-t border-gray-200"></div>

          {/* Section 4 */}
          <section className="space-y-4">
            <div className="flex items-start">
              <div className="flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 bg-[#7e0bb1] rounded-full flex items-center justify-center text-white font-bold text-sm sm:text-base mr-3 sm:mr-4 mt-1">
                4
              </div>
              <div className="flex-1">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-3">
                  General Terms
                </h2>
                <ul className="space-y-3 text-sm sm:text-base text-gray-700">
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span>By placing an order through this website, you agree to abide by these Terms and Conditions.</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span>Prices, menu items, and policies are subject to change without prior notice.</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span>The café reserves the right to refuse service to anyone under circumstances deemed appropriate by management.</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-[#7e0bb1] mr-2 mt-1">•</span>
                    <span>The café shall not be liable for any indirect, incidental, or consequential damages arising from the use of this platform or its services.</span>
                  </li>
                </ul>
              </div>
            </div>
          </section>

          {/* Footer Note */}
          <div className="mt-8 pt-6 border-t border-gray-200">
            <p className="text-xs sm:text-sm text-center text-gray-500">
              Last updated: October 5, 2025
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
