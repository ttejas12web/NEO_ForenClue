import { RotateCcw, RefreshCw, AlertCircle, Clock, ShieldCheck, PackageCheck } from 'lucide-react';
import { SEO } from '@/components/layout/SEO';
import { Link } from 'react-router-dom';

export default function RefundPolicy() {
  return (
    <div className="py-20 px-4 max-w-4xl mx-auto">
      <SEO 
        title="Refund, Cancellation & Return Policy"
        description="Review ForenClue Ventures' official Refund, Cancellation, and Return policies regarding study materials, books, forensic kits, and learning services."
        keywords="forenclue refund policy, return policy, cancellation terms, forensic study material refund"
        canonicalPath="/refund-policy"
      />

      <div className="text-center mb-16">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-warning/10 border border-warning/20 mb-6 shadow-[0_0_30px_rgba(255,165,0,0.2)]">
          <RotateCcw className="text-warning" size={32} />
        </div>
        <h1 className="text-4xl md:text-5xl font-heading font-black mb-4 uppercase tracking-tight">
          Refund, Cancellation & <span className="text-warning">Return Policy</span>
        </h1>
        <p className="text-text-muted text-sm max-w-xl mx-auto">
          ForenClue Ventures (&quot;Platform Owner&quot;, &quot;we&quot;, &quot;us&quot;) is committed to fair, transparent service delivery and customer satisfaction.
        </p>
      </div>

      <div className="space-y-12 text-base text-text-muted leading-relaxed">
        
        {/* Quick Highlights Banner */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-surface p-6 border border-black/10 dark:border-white/10 rounded-xl">
          <div className="flex items-start gap-3">
            <Clock className="text-warning shrink-0 mt-1" size={20} />
            <div>
              <p className="font-bold text-text-main text-sm">4 Days Cancellation</p>
              <p className="text-xs text-text-muted">Requests considered within 4 days of placing order.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <PackageCheck className="text-warning shrink-0 mt-1" size={20} />
            <div>
              <p className="font-bold text-text-main text-sm">2 Days Return Window</p>
              <p className="text-xs text-text-muted">Refund/exchange within first 2 days of delivery.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <RefreshCw className="text-warning shrink-0 mt-1" size={20} />
            <div>
              <p className="font-bold text-text-main text-sm">2 Days Refund Payout</p>
              <p className="text-xs text-text-muted">Approved refunds are processed in 2 business days.</p>
            </div>
          </div>
        </div>

        {/* SECTION 1: Refund and Cancellation Policy */}
        <section className="bg-surface p-8 border border-black/10 dark:border-white/10 relative overflow-hidden rounded-xl">
          <div className="absolute top-0 right-0 w-32 h-32 bg-warning/5 rounded-full blur-[50px] -z-10"></div>
          <div className="flex items-center gap-3 mb-6">
            <span className="px-3 py-1 bg-warning/15 text-warning font-bold text-xs rounded-full uppercase tracking-wider">Part 1</span>
            <h2 className="text-2xl font-heading font-bold text-text-main uppercase tracking-wide">Refund and Cancellation Policy</h2>
          </div>
          <p className="mb-6 text-sm text-text-muted">
            This refund and cancellation policy outlines how you can cancel or seek a refund for a product or service that you have purchased through the Platform (<a href="https://forenclue.in" className="text-warning hover:underline">https://forenclue.in</a>). Under this policy:
          </p>

          <div className="space-y-6 text-sm">
            <div className="flex items-start gap-4 p-4 bg-base/50 rounded-lg border border-black/5 dark:border-white/5">
              <span className="w-6 h-6 rounded-full bg-warning/20 text-warning font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">1</span>
              <div>
                <h3 className="font-bold text-text-main mb-1">Cancellation Request Window</h3>
                <p>
                  Cancellation requests for paid enrollments, workshops, or study material orders are considered if submitted within <strong>4 days</strong> of placing the order. For physical study materials or forensic kits, once a shipment has been dispatched via our courier partner, the order cannot be cancelled in transit; however, eligible return requests may still be initiated upon delivery.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-4 bg-base/50 rounded-lg border border-black/5 dark:border-white/5">
              <span className="w-6 h-6 rounded-full bg-warning/20 text-warning font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">2</span>
              <div>
                <h3 className="font-bold text-text-main mb-1">Digital Courses, Webinars &amp; Downloadable Study Materials</h3>
                <p>
                  Because digital courses, recorded masterclasses, downloadable e-books, and live workshop seats provide immediate access to proprietary academic material, cancellations are accepted only if the learner has not substantially accessed the course modules, downloaded the study pack, or generated a completion certificate. If you experience a technical defect or duplicate payment, <strong>ForenClue Ventures</strong> will promptly verify and process a full refund or access restoration.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-4 bg-base/50 rounded-lg border border-black/5 dark:border-white/5">
              <span className="w-6 h-6 rounded-full bg-warning/20 text-warning font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">3</span>
              <div>
                <h3 className="font-bold text-text-main mb-1">Damaged, Defective, or Incorrect Study Kits Reporting</h3>
                <p>
                  In case of receipt of a damaged, misprinted, or defective physical book or forensic practice kit, please report the issue to our support desk within <strong>4 days</strong> of delivery along with your order ID and supporting photographs. Our quality review team will inspect the claim and arrange a replacement or refund accordingly.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-4 bg-base/50 rounded-lg border border-black/5 dark:border-white/5">
              <span className="w-6 h-6 rounded-full bg-warning/20 text-warning font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">4</span>
              <div>
                <h3 className="font-bold text-text-main mb-1">Live Workshop &amp; Event Rescheduling</h3>
                <p>
                  If a scheduled live forensic webinar or training workshop is cancelled or rescheduled by ForenClue Ventures and you are unable to attend the revised date, you are entitled to either a complimentary transfer to the next cohort or a 100% refund of your registration fee.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-4 bg-base/50 rounded-lg border border-black/5 dark:border-white/5">
              <span className="w-6 h-6 rounded-full bg-warning/20 text-warning font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">5</span>
              <div>
                <h3 className="font-bold text-text-main mb-1">Refund Processing Timeline</h3>
                <p>
                  Once a refund is approved by ForenClue Ventures, it is initiated within <strong>2 business days</strong> back to your original payment method. Bank or payment gateway settlement timelines may take an additional 3–5 business days depending on your issuing bank.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Return Policy */}
        <section className="bg-surface p-8 border border-black/10 dark:border-white/10 relative overflow-hidden rounded-xl">
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-warning/5 rounded-full blur-[50px] -z-10"></div>
          <div className="flex items-center gap-3 mb-6">
            <span className="px-3 py-1 bg-warning/15 text-warning font-bold text-xs rounded-full uppercase tracking-wider">Part 2</span>
            <h2 className="text-2xl font-heading font-bold text-text-main uppercase tracking-wide">Return &amp; Replacement Policy (Physical Materials)</h2>
          </div>

          <div className="space-y-4 text-sm">
            <p>
              For physical printed study guides, workbooks, or forensic demonstration kits shipped by ForenClue Ventures, return or replacement requests must be raised within <strong>2 days</strong> of delivery. Requests submitted after this window cannot be accommodated for exchange or refund.
            </p>
            
            <h3 className="font-bold text-text-main pt-2">Eligibility for Return or Exchange:</h3>
            <ul className="list-disc pl-6 space-y-2 text-text-main">
              <li>The physical study material or kit must be unused and in the same condition as received.</li>
              <li>Original packaging, seals, and enclosed educational accessories must remain intact.</li>
              <li>Promotional or discounted bundle items are eligible for replacement only if received damaged or defective.</li>
              <li>Replacements are dispatched at no extra shipping cost once a damage or defect claim is verified.</li>
            </ul>

            <h3 className="font-bold text-text-main pt-2">Exempted Items &amp; Verification Process:</h3>
            <p>
              Issued digital certificates, completed live workshop seats, and fully accessed digital course downloads are exempt from returns once consumed, as clearly indicated at checkout.
            </p>
            <p>
              For approved physical returns, once your returned parcel is received and verified by our Pune office, we will notify you by email and process your replacement or refund within 2 business days.
            </p>
          </div>
        </section>

        {/* Support & Assistance */}
        <section className="bg-surface p-8 border border-black/10 dark:border-white/10 rounded-xl text-center space-y-4">
          <ShieldCheck size={36} className="text-warning mx-auto" />
          <h3 className="text-xl font-bold font-heading text-text-main uppercase tracking-wide">
            Need Help with an Order or Cancellation?
          </h3>
          <p className="text-sm max-w-lg mx-auto text-text-muted">
            Our support desk is available Monday through Friday (9:00 - 18:00 IST). Write to us with your order details and registered email ID for prompt assistance.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-4">
            <Link 
              to="/contact" 
              className="px-6 py-2.5 bg-warning text-crust font-bold text-xs uppercase tracking-wider rounded hover:bg-warning-dark transition-colors"
            >
              Contact Support
            </Link>
            <a 
              href="mailto:forenclue@gmail.com" 
              className="px-6 py-2.5 bg-base border border-black/15 dark:border-white/10 text-text-main font-bold text-xs uppercase tracking-wider rounded hover:border-warning transition-colors"
            >
              Email forenclue@gmail.com
            </a>
          </div>
        </section>

      </div>
    </div>
  );
}
