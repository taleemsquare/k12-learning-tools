/**
 * Official documents this mapping points to. We link to them; we do not copy
 * their text. Licences are stated by the publishers (checked December 2026);
 * check the publisher's site before reusing any official wording.
 */
export interface Source {
  id: string;
  title: string;
  publisher: string;
  url: string;
  licenceNote: string;
  checked: string;
}

export const SOURCES: readonly Source[] = [
  {
    id: "ccss-math",
    title: "Common Core State Standards for Mathematics",
    publisher:
      "National Governors Association Center for Best Practices and Council of Chief State School Officers",
    url: "https://www.thecorestandards.org/Math/",
    licenceNote:
      "Used under the publisher's public licence; only domain codes are referenced here.",
    checked: "2026-12-11",
  },
  {
    id: "ccss-ela",
    title: "Common Core State Standards for English Language Arts & Literacy",
    publisher:
      "National Governors Association Center for Best Practices and Council of Chief State School Officers",
    url: "https://www.thecorestandards.org/ELA-Literacy/",
    licenceNote:
      "Used under the publisher's public licence; only strand codes are referenced here.",
    checked: "2026-12-11",
  },
  {
    id: "england-maths",
    title: "National curriculum in England: mathematics programmes of study",
    publisher: "Department for Education (GOV.UK)",
    url: "https://www.gov.uk/government/publications/national-curriculum-in-england-mathematics-programmes-of-study",
    licenceNote: "Open Government Licence v3.0 (as stated on GOV.UK).",
    checked: "2026-12-11",
  },
  {
    id: "england-english",
    title: "National curriculum in England: English programmes of study",
    publisher: "Department for Education (GOV.UK)",
    url: "https://www.gov.uk/government/publications/national-curriculum-in-england-english-programmes-of-study",
    licenceNote: "Open Government Licence v3.0 (as stated on GOV.UK).",
    checked: "2026-12-11",
  },
  {
    id: "gcse-maths",
    title: "GCSE mathematics: subject content and assessment objectives",
    publisher: "Department for Education (GOV.UK)",
    url: "https://www.gov.uk/government/publications/gcse-mathematics-subject-content-and-assessment-objectives",
    licenceNote: "Open Government Licence v3.0 (as stated on GOV.UK).",
    checked: "2026-12-11",
  },
  {
    id: "australian-curriculum",
    title: "Australian Curriculum, Version 9.0",
    publisher: "Australian Curriculum, Assessment and Reporting Authority (ACARA)",
    url: "https://www.australiancurriculum.edu.au/",
    licenceNote: "See ACARA's terms of use; only strand names and year levels are referenced here.",
    checked: "2026-12-11",
  },
  {
    id: "naplan",
    title: "NAPLAN",
    publisher: "ACARA (National Assessment Program)",
    url: "https://www.nap.edu.au/naplan",
    licenceNote: "Referenced for test years (3, 5, 7, 9) and domains only.",
    checked: "2026-12-11",
  },
  {
    id: "ontario-math",
    title: "Ontario curriculum: elementary mathematics",
    publisher: "Ontario Ministry of Education",
    url: "https://www.dcp.edu.gov.on.ca/en/curriculum/elementary-mathematics",
    licenceNote: "Linked only.",
    checked: "2026-12-11",
  },
  {
    id: "bc-math",
    title: "B.C. Curriculum: Mathematics (K–12)",
    publisher: "British Columbia Ministry of Education and Child Care",
    url: "https://curriculum.gov.bc.ca/curriculum/mathematics",
    licenceNote: "Linked only.",
    checked: "2026-12-11",
  },
  {
    id: "ib-programmes",
    title: "IB education programmes (PYP, MYP, DP)",
    publisher: "International Baccalaureate Organization",
    url: "https://www.ibo.org/programmes/",
    licenceNote: "Linked only; programme ages as published by the IB.",
    checked: "2026-12-11",
  },
  {
    id: "khda",
    title: "Knowledge and Human Development Authority (Dubai private schools)",
    publisher: "Government of Dubai",
    url: "https://web.khda.gov.ae/en",
    licenceNote: "Linked only.",
    checked: "2026-12-11",
  },
  {
    id: "uae-moe",
    title: "UAE Ministry of Education",
    publisher: "Government of the United Arab Emirates",
    url: "https://www.moe.gov.ae/",
    licenceNote: "Linked only.",
    checked: "2026-12-11",
  },
];

export function getSource(id: string): Source {
  const s = SOURCES.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown source "${id}"`);
  return s;
}
