export type Project = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  stage: string;
  imageUrls: string[];
  videoUrls: string[];
  socialUrls: string[];
  published: boolean;
  sortOrder: number;
};

export const demoProjects: Project[] = [
  {
    id: "flosser",
    name: "FLOSSER",
    tagline: "A project in the IAH portfolio",
    description:
      "FLOSSER is part of Infinity Axis Holding's growing project portfolio. More details will be shared as the project develops.",
    stage: "In development",
    imageUrls: [],
    videoUrls: [],
    socialUrls: [],
    published: true,
    sortOrder: 1,
  },
  {
    id: "nfc-rfid-security",
    name: "NFC & RFID security",
    tagline: "Protection for connected, everyday products",
    description:
      "Research and development focused on protecting NFC and RFID-enabled products and the information they carry.",
    stage: "Research & development",
    imageUrls: [],
    videoUrls: [],
    socialUrls: [],
    published: true,
    sortOrder: 2,
  },
  {
    id: "edc-leather",
    name: "EDC & leather goods",
    tagline: "Purposeful products for everyday carry",
    description:
      "Designing practical EDC and leather products, including concepts with an emphasis on protection and thoughtful details.",
    stage: "In development",
    imageUrls: [],
    videoUrls: [],
    socialUrls: [],
    published: true,
    sortOrder: 3,
  },
  {
    id: "games",
    name: "Games",
    tagline: "Interactive ideas and experiences",
    description:
      "IAH explores game concepts alongside physical products, security technology, and new startup ideas.",
    stage: "Exploration",
    imageUrls: [],
    videoUrls: [],
    socialUrls: [],
    published: true,
    sortOrder: 4,
  },
];
