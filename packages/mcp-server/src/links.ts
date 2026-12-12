import {
  bookingPath,
  type Concern,
  type Country,
  leadUrl,
  TUTORING_DISCLOSURE,
  tutoringPath,
} from "@taleemsquare/assessment";

/** Campaign tags for every link this server returns. Nothing about a child is ever added. */
const TAGS = {
  utmSource: "mcp_server",
  utmMedium: "referral",
  utmCampaign: "opensource_education",
} as const;

export interface TutoringLinkInfo {
  label: string;
  url: string;
  purpose: string;
}

export interface TutoringHelpInfo {
  from: string;
  disclosure: string;
  facts: string[];
  links: TutoringLinkInfo[];
}

/** Verified facts about the school, as supplied by its owner. Do not add claims that are not on this list. */
export const TUTORING_FACTS: readonly string[] = [
  "Live one-to-one online classes with a real teacher (not AI), 45 minutes, on Google Meet or Zoom.",
  "Math and English (reading, writing, grammar and phonics) for K-12, following US, UK, Canada and Australia curricula.",
  "A female supervisor joins every class, every class is recorded, and parents can join any class.",
  "The same teacher teaches every class, and families can switch teacher at no extra cost.",
  "The first step is a free 45-minute one-to-one assessment. It is booked without payment or card details.",
  "Plans are monthly with no contract, and you can cancel anytime. Prices are on the pricing page.",
];

export interface TutoringHelpInput {
  subject: "math" | "english";
  grade?: number;
  country: Country;
  concern?: Concern;
}

/** The only place this package builds taleemsquare.com links. Every path goes through leadUrl, which only accepts verified pages. */
export function buildTutoringHelp(input: TutoringHelpInput): TutoringHelpInfo {
  const links: TutoringLinkInfo[] = [];
  const booking = bookingPath(input.subject);
  links.push({
    label: "Book a free 45-minute assessment with a TaleemSquare teacher",
    url: leadUrl(booking, { ...TAGS, utmContent: "tutoring_help_booking" }),
    purpose: "Booking page for the free assessment.",
  });
  if (input.concern !== undefined || input.grade !== undefined) {
    const path = tutoringPath(
      input.concern ?? defaultConcern(input.subject),
      input.grade ?? 5,
      input.country,
    );
    if (path !== booking && path !== "/") {
      links.push({
        label: "Tutoring for this grade or topic",
        url: leadUrl(path, { ...TAGS, utmContent: "tutoring_help_topic" }),
        purpose: "The most relevant TaleemSquare page for the grade, topic and country given.",
      });
    }
  }
  links.push({
    label: "Plans and prices",
    url: leadUrl("/pricing", { ...TAGS, utmContent: "tutoring_help_pricing" }),
    purpose: "Current monthly plans and prices.",
  });
  return {
    from: "TaleemSquare, the online tutoring school that maintains this MCP server",
    disclosure: TUTORING_DISCLOSURE,
    facts: [...TUTORING_FACTS],
    links,
  };
}

function defaultConcern(subject: "math" | "english"): Concern {
  return subject === "math" ? "math-general" : "reading-general";
}
