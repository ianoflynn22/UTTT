import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { LegalPage } from "@/components/LegalPage";
import { CONSENT_KEY, setAnalyticsOptOut } from "@/lib/analytics";

export const Route = createFileRoute("/privacy")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "Privacy Policy — Ultimate Tic-Tac-Toe Plus" },
      { name: "description", content: "What data UTTT+ collects, why, and your rights under GDPR." },
      { property: "og:title", content: "Privacy Policy — Ultimate Tic-Tac-Toe Plus" },
      { property: "og:description", content: "What data UTTT+ collects, why, and your rights under GDPR." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://utttplus.com/privacy" }],
  }),
  component: Privacy,
});

function Privacy() {
  return (
    <LegalPage title="Privacy Policy" updated="23 December 2026">
      <p>UTTT+ (utttplus.com) is run by Ian O Flynn in Ireland. This page explains what we collect and why.</p>
      <h2>What we collect</h2>
      <ul>
        <li>Account details: email address, username and (optionally) country.</li>
        <li>Game data: online games, moves, results, ratings, friends and challenges.</li>
        <li>On your device: puzzle streaks and your record against the bots are kept in your browser. If you sign in, puzzle solves are also saved to your account.</li>
        <li>AI analysis: moves from games you choose to analyse are sent to an AI model to create tips.</li>
        <li>Analytics: pages visited and events like sign-ups and games played, via Google Analytics. In the EEA, UK and Switzerland this only uses cookies if you agree in our consent message. Everywhere, you can turn it off below.</li>
        <li>Ads: the site is funded by ads from Google AdSense. In the EEA, UK and Switzerland, Google's consent message asks before cookies are used for ads, and you can choose "Do not consent".</li>
      </ul>
      <h2>Why</h2>
      <p>To run your account and online play (contract), keep the game fair (legitimate interest), improve the site (your consent in the EEA, UK and Switzerland, legitimate interest elsewhere, for analytics), and show ads (your consent in the EEA, UK and Switzerland).</p>
      <h2>Who sees it</h2>
      <p>Other signed-in players see your username, country, ratings and records. We use service providers to host the site, sign you in (including Google and Apple), run AI analysis and measure traffic. We never sell your data.</p>
      <h2>How long</h2>
      <p>We keep your data while your account exists. Ask us to delete your account and we'll remove your personal data.</p>
      <h2>Your rights</h2>
      <p>You can ask to access, correct, delete or export your data, or change your consent at any time: use the "Privacy and cookie settings" link that Google's consent message adds to the page, or the switch below. You can also complain to the Irish Data Protection Commission.</p>
      <h2>Advertising cookies</h2>
      <p>
        Third-party vendors, including Google, use cookies to serve ads based on your previous visits to this site or other
        websites. Google's advertising cookies let Google and its partners show you ads based on your visits to this site and/or
        other sites on the internet. You can read{" "}
        <a href="https://policies.google.com/technologies/partner-sites" className="underline" target="_blank" rel="noopener noreferrer">
          how Google uses information from sites that use its services
        </a>
        .
      </p>
      <p>
        You can opt out of personalised advertising in{" "}
        <a href="https://www.google.com/settings/ads" className="underline" target="_blank" rel="noopener noreferrer">
          Google's Ads Settings
        </a>
        , and opt out of other vendors' cookies for personalised advertising at{" "}
        <a href="https://www.aboutads.info/choices/" className="underline" target="_blank" rel="noopener noreferrer">
          www.aboutads.info
        </a>{" "}
        (or{" "}
        <a href="https://www.youronlinechoices.eu/" className="underline" target="_blank" rel="noopener noreferrer">
          youronlinechoices.eu
        </a>{" "}
        in Europe). In the EEA, UK and Switzerland, Google's consent message lets you see and choose the ad partners used on this site.
      </p>
      <h2>Analytics on this device</h2>
      <AnalyticsSwitch />
      <h2>Contact</h2>
      <p>Email: help@utttplus.com</p>
    </LegalPage>
  );
}

function AnalyticsSwitch() {
  const [off, setOff] = useState<boolean | null>(null);
  useEffect(() => setOff(localStorage.getItem(CONSENT_KEY) === "no"), []);
  if (off === null) return null;
  return (
    <p>
      Analytics is <strong>{off ? "off" : "on"}</strong> on this device.{" "}
      <button
        type="button"
        className="underline"
        onClick={() => {
          setAnalyticsOptOut(!off);
          setOff(!off);
        }}
      >
        {off ? "Turn it back on" : "Turn it off"}
      </button>
    </p>
  );
}
