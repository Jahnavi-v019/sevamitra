export type ChatIntentId =
  | "welcome"
  | "customer_find"
  | "find_plumber"
  | "find_cobbler"
  | "find_electrician"
  | "find_carpenter"
  | "find_tailor"
  | "find_bicycle"
  | "find_other"
  | "customer_contact"
  | "vendor_register"
  | "vendor_login"
  | "vendor_profile"
  | "vendor_services"
  | "vendor_qr"
  | "vendor_status"
  | "gov_registration"
  | "gov_svanidhi"
  | "gov_udyam_eshram"
  | "gov_documents"
  | "website_learning"
  | "website_overview"
  | "privacy_safety"
  | "fallback";

type IntentRule = {
  intentId: Exclude<ChatIntentId, "welcome" | "fallback">;
  phrases: string[];
  keywords: string[];
  priorityBoost?: number;
};

const SENSITIVE_NUMBER_PATTERN =
  /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b|\b[A-Z]{5}\d{4}[A-Z]\b/i;

const INTENT_RULES: IntentRule[] = [
  {
    intentId: "privacy_safety",
    phrases: [
      "share otp",
      "upi pin",
      "bank password",
      "aadhaar number",
      "pan number",
      "otp ಕೇಳ",
      "ಬ್ಯಾಂಕ್ ವಿವರ",
    ],
    keywords: ["otp", "pin", "scam", "fraud", "ವಂಚನೆ"],
    priorityBoost: 2,
  },
  {
    intentId: "find_plumber",
    phrases: [
      "nearby plumber",
      "find plumber",
      "tap repair",
      "pipe leak",
      "ಪ್ಲಂಬರ್ ಹುಡುಕ",
      "ನಲ್ಲಿ ದುರಸ್ತಿ",
    ],
    keywords: ["plumber", "plumbing", "pipe", "tap", "leak", "ಪ್ಲಂಬರ್", "ನಲ್ಲಿ", "ಪೈಪ್"],
    priorityBoost: 3,
  },
  {
    intentId: "find_cobbler",
    phrases: [
      "find cobbler",
      "shoe repair",
      "footwear repair",
      "ಚಮ್ಮಾರ ಹುಡುಕ",
      "ಪಾದರಕ್ಷೆ ದುರಸ್ತಿ",
    ],
    keywords: [
      "cobbler",
      "shoe",
      "shoes",
      "footwear",
      "sandal",
      "chappal",
      "sole",
      "ಚಮ್ಮಾರ",
      "ಪಾದರಕ್ಷೆ",
      "ಚಪ್ಪಲಿ",
    ],
    priorityBoost: 3,
  },
  {
    intentId: "find_electrician",
    phrases: [
      "find electrician",
      "search electrician",
      "wiring check",
      "ಎಲೆಕ್ಟ್ರಿಷಿಯನ್ ಹುಡುಕ",
    ],
    keywords: [
      "electrician",
      "electrical",
      "wiring",
      "switch",
      "fan",
      "ಎಲೆಕ್ಟ್ರಿಷಿಯನ್",
      "ವಿದ್ಯುತ್",
      "ವೈರಿಂಗ್",
    ],
    priorityBoost: 3,
  },
  {
    intentId: "find_carpenter",
    phrases: ["find carpenter", "wood work", "furniture repair", "ಬಡಗಿ ಹುಡುಕ"],
    keywords: [
      "carpenter",
      "furniture",
      "door",
      "hinge",
      "wood",
      "ಬಡಗಿ",
      "ಮರಗೆಲಸ",
      "ಪೀಠೋಪಕರಣ",
    ],
    priorityBoost: 3,
  },
  {
    intentId: "find_tailor",
    phrases: ["find tailor", "blouse stitching", "ದರ್ಜಿ ಹುಡುಕ"],
    keywords: [
      "tailor",
      "tailoring",
      "stitch",
      "stitching",
      "alteration",
      "zip",
      "blouse",
      "ದರ್ಜಿ",
      "ಹೊಲಿಗೆ",
      "ಬಟ್ಟೆ",
    ],
    priorityBoost: 3,
  },
  {
    intentId: "find_bicycle",
    phrases: ["bicycle repair", "cycle repair", "puncture repair", "ಸೈಕಲ್ ದುರಸ್ತಿ"],
    keywords: ["bicycle", "cycle", "puncture", "brake", "ಸೈಕಲ್", "ಪಂಕ್ಚರ್"],
    priorityBoost: 3,
  },
  {
    intentId: "find_other",
    phrases: ["other service", "umbrella repair", "knife sharpening", "gas stove"],
    keywords: ["umbrella", "knife", "stove", "ಛತ್ರಿ", "ಚಾಕು", "ಗ್ಯಾಸ್"],
    priorityBoost: 2,
  },
  {
    intentId: "customer_contact",
    phrases: [
      "contact a service provider",
      "contact vendor",
      "call vendor",
      "whatsapp vendor",
      "ಸಂಪರ್ಕಿಸುವುದು ಹೇಗೆ",
      "ಫೋನ್ ಸಂಖ್ಯೆ",
    ],
    keywords: [
      "contact",
      "call",
      "phone",
      "whatsapp",
      "number",
      "message",
      "ಸಂಪರ್ಕ",
      "ಕರೆ",
      "ವಾಟ್ಸಾಪ್",
    ],
    priorityBoost: 2,
  },
  {
    intentId: "vendor_qr",
    phrases: [
      "qr code",
      "get my qr",
      "download qr",
      "print qr",
      "ಕ್ಯೂಆರ್ ಕೋಡ್",
    ],
    keywords: ["qr", "scan", "png", "slug", "ಕ್ಯೂಆರ್", "ಸ್ಕ್ಯಾನ್"],
    priorityBoost: 3,
  },
  {
    intentId: "vendor_services",
    phrases: [
      "add service",
      "add services",
      "rate card",
      "starting from",
      "fixed price",
      "ದರ ಪಟ್ಟಿ",
      "ಸೇವೆ ಸೇರಿಸ",
    ],
    keywords: [
      "rate",
      "price",
      "prices",
      "pricing",
      "ratecard",
      "services",
      "ದರ",
      "ಬೆಲೆ",
    ],
    priorityBoost: 2,
  },
  {
    intentId: "vendor_status",
    phrases: [
      "pending review",
      "sevamitra verified",
      "verified badge",
      "ಪರಿಶೀಲನೆ ಬಾಕಿ",
      "ದೃಢೀಕೃತ",
    ],
    keywords: [
      "pending",
      "verified",
      "approved",
      "rejected",
      "status",
      "badge",
      "ಅನುಮೋದನೆ",
      "ಪರಿಶೀಲನೆ",
      "ಸ್ಥಿತಿ",
    ],
    priorityBoost: 2,
  },
  {
    intentId: "vendor_profile",
    phrases: [
      "update my profile",
      "edit profile",
      "vendor dashboard",
      "working hours",
      "ಪ್ರೊಫೈಲ್ ನವೀಕರಿಸ",
      "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
    ],
    keywords: [
      "dashboard",
      "profile",
      "availability",
      "hours",
      "edit",
      "ಪ್ರೊಫೈಲ್",
      "ಸಮಯ",
    ],
    priorityBoost: 2,
  },
  {
    intentId: "vendor_login",
    phrases: [
      "how do i log in",
      "log in",
      "vendor login",
      "admin login",
      "forgot password",
      "reset password",
      "ಲಾಗಿನ್ ಆಗುವುದು",
      "ಪಾಸ್‌ವರ್ಡ್ ಮರೆತ",
    ],
    keywords: [
      "login",
      "signin",
      "sign in",
      "password",
      "admin",
      "ಲಾಗಿನ್",
      "ಪಾಸ್‌ವರ್ಡ್",
      "ನಿರ್ವಾಹಕ",
    ],
    priorityBoost: 2,
  },
  {
    intentId: "vendor_register",
    phrases: [
      "register as a vendor",
      "sign up",
      "create account",
      "ವ್ಯಾಪಾರಿಯಾಗಿ ನೋಂದಣಿ",
      "ಖಾತೆ ರಚಿಸ",
    ],
    keywords: [
      "register",
      "signup",
      "join",
      "onboard",
      "ವ್ಯಾಪಾರಿ ನೋಂದಣಿ",
      "ಖಾತೆ",
    ],
    priorityBoost: 1,
  },
  {
    intentId: "gov_svanidhi",
    phrases: [
      "pm svanidhi",
      "pmsvanidhi",
      "svanidhi",
      "jansamarth",
      "ಪಿಎಂ ಸ್ವನಿಧಿ",
      "ಸ್ವನಿಧಿ",
    ],
    keywords: ["svanidhi", "loan", "credit", "myscheme", "mohua", "ಸ್ವನಿಧಿ", "ಸಾಲ"],
    priorityBoost: 3,
  },
  {
    intentId: "gov_udyam_eshram",
    phrases: [
      "e shram",
      "e-shram",
      "eshram",
      "udyam registration",
      "seva sindhu",
      "karnataka one",
      "ಇ-ಶ್ರಮ್",
      "ಉದ್ಯಮ್",
      "ಸೇವಾ ಸಿಂಧು",
    ],
    keywords: ["udyam", "eshram", "msme", "ಉದ್ಯಮ್", "ಇ-ಶ್ರಮ್"],
    priorityBoost: 3,
  },
  {
    intentId: "gov_documents",
    phrases: [
      "document checklist",
      "documents required",
      "document preparation",
      "ದಾಖಲೆ ಪಟ್ಟಿ",
      "ಅಗತ್ಯ ದಾಖಲೆ",
    ],
    keywords: [
      "document",
      "documents",
      "checklist",
      "passbook",
      "aadhaar",
      "pan",
      "photo",
      "ದಾಖಲೆ",
      "ಪಾಸ್‌ಬುಕ್",
      "ಆಧಾರ್",
    ],
    priorityBoost: 2,
  },
  {
    intentId: "gov_registration",
    phrases: [
      "street vendor registration",
      "government registration",
      "certificate of vending",
      "town vending committee",
      "letter of recommendation",
      "official links",
      "government links",
      "ಸರ್ಕಾರಿ ನೋಂದಣಿ",
      "ಮಾರಾಟ ಪ್ರಮಾಣಪತ್ರ",
      "ಅಧಿಕೃತ ಕೊಂಡಿ",
    ],
    keywords: [
      "government",
      "gov",
      "cov",
      "tvc",
      "lor",
      "license",
      "municipal",
      "scheme",
      "portal",
      "ಸರ್ಕಾರಿ",
      "ಪೋರ್ಟಲ್",
      "ಯೋಜನೆ",
      "ನೋಂದಣಿ",
    ],
    priorityBoost: 1,
  },
  {
    intentId: "website_learning",
    phrases: [
      "learning centre",
      "learning center",
      "digital literacy",
      "whatsapp business",
      "record keeping",
      "educational pdf",
      "ಕಲಿಕಾ ಕೇಂದ್ರ",
      "ಡಿಜಿಟಲ್",
    ],
    keywords: [
      "learning",
      "pdf",
      "pdfs",
      "video",
      "videos",
      "literacy",
      "handbook",
      "notebook",
      "records",
      "ಕಲಿಕಾ",
      "ಪಿಡಿಎಫ್",
      "ವೀಡಿಯೊ",
    ],
    priorityBoost: 2,
  },
  {
    intentId: "customer_find",
    phrases: [
      "find local services",
      "find vendors",
      "vendor directory",
      "find a worker",
      "nearby service",
      "ಸ್ಥಳೀಯ ಸೇವೆಗಳನ್ನು ಹುಡುಕಿ",
      "ಸೇವಾದಾರರನ್ನು ಹುಡುಕಿ",
      "ಸ್ಥಳೀಯ ಸೇವೆ",
    ],
    keywords: [
      "find",
      "search",
      "directory",
      "vendor",
      "vendors",
      "repair",
      "local",
      "nearby",
      "ಹುಡುಕಿ",
      "ಸೇವಾದಾರ",
      "ದುರಸ್ತಿ",
    ],
  },
  {
    intentId: "website_overview",
    phrases: [
      "how to use",
      "navigate",
      "website guide",
      "what is seva mitra",
      "ಸೇವಾ ಮಿತ್ರ ಎಂದರೇನು",
      "ವೆಬ್‌ಸೈಟ್",
    ],
    keywords: ["website", "menu", "pages", "help", "guide", "ಪುಟ", "ಸಹಾಯ", "ಮಾರ್ಗದರ್ಶಿ"],
  },
];

function normalizeInput(text: string): string {
  return text
    .toLowerCase()
    .replace(/[?!.,;:'"()[\]{}]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function matchAssistantIntent(rawQuery: string): ChatIntentId {
  const trimmed = rawQuery.trim();
  if (!trimmed) {
    return "fallback";
  }

  // Immediately warn if user pasted an Aadhaar-like 12-digit or PAN-like pattern
  if (SENSITIVE_NUMBER_PATTERN.test(trimmed)) {
    return "privacy_safety";
  }

  const normalized = normalizeInput(trimmed);
  const tokens = new Set(normalized.split(" ").filter(Boolean));

  let bestIntent: ChatIntentId = "fallback";
  let bestScore = 0;

  for (const rule of INTENT_RULES) {
    let score = 0;

    for (const phrase of rule.phrases) {
      if (normalized.includes(phrase)) {
        score += 5;
      }
    }

    for (const kw of rule.keywords) {
      if (tokens.has(kw) || (kw.length >= 4 && normalized.includes(kw))) {
        score += 2;
      }
    }

    if (score > 0 && rule.priorityBoost) {
      score += rule.priorityBoost;
    }

    if (score > bestScore) {
      bestScore = score;
      bestIntent = rule.intentId;
    }
  }

  return bestScore >= 2 ? bestIntent : "fallback";
}
