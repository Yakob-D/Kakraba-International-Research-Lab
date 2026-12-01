import type { Metadata } from "next";
import Footer from "../components/Footer";
import CookieSettingsButton from "../components/CookieSettingsButton";

export const metadata: Metadata = {
  title: "Privacy Policy | Kakraba Global Research Collaborative",
};

const CONTACT = "Kakrabaresearchgroup@gmail.com";

export default function PrivacyPage() {
  return (
    <div className="px-4 sm:px-8 md:px-16 py-6 sm:py-10">
      <article className="mx-auto max-w-3xl rounded-2xl border border-black/10 dark:border-white/10 bg-black/3 dark:bg-white/5 p-5 sm:p-8 md:p-10 shadow-md backdrop-blur-xl">
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-semibold">Privacy Policy</h1>
        <p className="mt-2 text-sm text-black/50 dark:text-white/50">Last updated: December 1, 2026</p>

        <div className="mt-8 space-y-8 text-base leading-relaxed text-black/70 dark:text-white/70 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-black dark:[&_h2]:text-white [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
          <section>
            <p>
              This policy explains what information the Kakraba Global Research
              Collaborative website collects, why, and the choices you have. We
              collect as little as we can.
            </p>
          </section>

          <section>
            <h2>Visitor statistics (only if you accept)</h2>
            <p className="mt-3">
              When you first visit, we ask whether we may count your visit. If
              you choose <strong>Accept</strong>, we store a cookie
              (<code>kgrc_vid</code>) containing a random ID, so we can count
              how many people visit and how often they return. We record:
            </p>
            <ul>
              <li>the random ID (it is not linked to your name or email),</li>
              <li>when each visit started and ended,</li>
              <li>which page each visit started on, and how many pages were viewed.</li>
            </ul>
            <p className="mt-3">
              We do <strong>not</strong> record your IP address, location,
              device or browser details, and we don&apos;t use this information
              for advertising or share it with anyone. The cookie lasts one
              year. Statistics are deleted after 13 months.
            </p>
            <p className="mt-3">
              If you choose <strong>Decline</strong>, nothing is recorded and
              no visitor ID is stored. We remember your choice with a small
              cookie (<code>kgrc_consent</code>) for about six months. If your
              browser sends a Global Privacy Control signal, we treat it as
              Decline.
            </p>
            <p className="mt-3">
              You can change your choice at any time: <CookieSettingsButton />.
            </p>
          </section>

          <section>
            <h2>Applications to join the lab</h2>
            <p className="mt-3">
              If you apply through the &ldquo;Join our team&rdquo; form, we
              collect your name, email address, how you heard about us, your
              reason for applying, and your CV. This is stored securely and
              sent to the lab&apos;s administrators to review your application.
              It is used only for that purpose.
            </p>
          </section>

          <section>
            <h2>Lab member portal</h2>
            <p className="mt-3">
              Lab members who log in to update their profile use their email
              address to sign in. Login uses essential cookies that keep you
              signed in; these are required for the portal to work and are not
              used for statistics. Information members add to their profile
              (name, role, bio, photo and CV) is shown publicly on the People
              page once approved.
            </p>
          </section>

          <section>
            <h2>Who can see this information</h2>
            <p className="mt-3">
              Visitor statistics, applications and portal data are accessible
              only to authorized lab administrators. The data is stored with
              our service providers, Supabase (database and file storage) and
              Vercel (website hosting), and emails are delivered through
              Resend and Google.
            </p>
          </section>

          <section>
            <h2>Your choices and contact</h2>
            <p className="mt-3">
              To ask what information we hold about you, or to have it
              corrected or deleted, email{" "}
              <a href={`mailto:${CONTACT}`} className="underline underline-offset-4">
                {CONTACT}
              </a>
              .
            </p>
          </section>
        </div>
      </article>

      <Footer />
    </div>
  );
}
