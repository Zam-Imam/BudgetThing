export interface ParsedReceipt {
  amount: number | null;
  date: string | null; // YYYY-MM-DD
  description: string | null;
  suggestedCategory: string | null; // category name
}

/**
 * Category keyword map — maps keywords found in receipt text to category names.
 */
const CATEGORY_KEYWORDS: Record<string, string[]> = {
  "Food & Drinks": [
    "restaurant", "cafe", "coffee", "pizza", "burger", "food", "swiggy",
    "zomato", "dominos", "mcdonald", "kfc", "starbucks", "subway",
    "bakery", "tea", "juice", "bar", "pub", "dining", "eat", "biryani",
    "hotel", "dhaba", "canteen", "mess", "tiffin", "chai", "dosa",
    "grocery", "supermarket", "bigbasket", "blinkit", "zepto", "dmart",
    "reliance fresh", "more", "spar", "deli", "bistro", "eatery", "burger king",
    "wendys", "taco bell", "dunkin", "kitchen", "grill", "bbq", "sweets"
  ],
  Transport: [
    "uber", "ola", "rapido", "metro", "bus", "train", "irctc", "fuel",
    "petrol", "diesel", "parking", "toll", "auto", "rickshaw", "cab",
    "flight", "airline", "indigo", "spicejet", "airport", "makemytrip",
    "yatra", "goibibo", "irctc", "taxi", "gas", "shell", "hpcl", "bpcl",
    "indian oil"
  ],
  Shopping: [
    "amazon", "flipkart", "myntra", "ajio", "mall", "store", "shop",
    "clothing", "fashion", "electronics", "mobile", "phone", "laptop",
    "shoe", "accessory", "jewel", "watch", "decor", "zara", "h&m", "retail",
    "apparel", "boutique", "superstore", "mart", "ikea", "nykaa", "croma", "reliance digital"
  ],
  "Bills & Utilities": [
    "electricity", "water", "gas", "internet", "wifi", "broadband",
    "airtel", "jio", "vi", "vodafone", "bsnl", "bill", "recharge",
    "postpaid", "prepaid", "rent", "maintenance", "insurance", "bescom",
    "tatasky", "d2h", "utility", "municipal"
  ],
  Entertainment: [
    "movie", "cinema", "pvr", "inox", "netflix", "spotify", "hotstar",
    "prime video", "game", "gaming", "concert", "event", "ticket",
    "amusement", "park", "zoo", "club", "apple music", "youtube", "bookmyshow",
    "theater", "play", "steam", "playstation", "xbox", "nintendo"
  ],
  Health: [
    "pharmacy", "medical", "hospital", "clinic", "doctor", "medicine",
    "apollo", "medplus", "1mg", "pharmeasy", "netmeds", "gym", "fitness",
    "lab", "diagnostic", "test", "scan", "health", "dental", "dentist",
    "cult.fit", "yoga", "wellness"
  ],
  Education: [
    "book", "course", "udemy", "coursera", "school", "college", "tuition",
    "coaching", "class", "exam", "stationery", "notebook", "library",
    "university", "academy", "institute", "tutorial"
  ],
};

/**
 * Extract the most likely total amount from OCR text.
 * Prioritizes lines with "total", "grand total", "amount", "net", "payable".
 */
function extractAmount(text: string): number | null {
  const lines = text.split("\n").map((l) => l.trim());

  // Step 1: Look for "total"-like labels with an amount on the same line
  const totalPatterns = [
    /(?:grand\s*total|total\s*(?:amount|amt|payable|due|bill)?|net\s*(?:amount|amt|payable)|amount\s*(?:due|payable)|pay(?:able)?)\s*[:\-]?\s*[₹$€£]?\s*([\d,]+(?:\.\d{1,2})?)/i,
    /[₹$€£]\s*([\d,]+(?:\.\d{1,2})?)\s*(?:total|grand|net|payable)/i,
    /(?:rs\.?|inr)\s*([\d,]+(?:\.\d{1,2})?)/i,
  ];

  // Prioritize lines containing "total" keywords
  const totalLines = lines.filter((l) =>
    /total|grand|net\s*amount|payable|amount\s*due/i.test(l)
  );

  for (const line of totalLines) {
    for (const pattern of totalPatterns) {
      const match = line.match(pattern);
      if (match) {
        const val = parseFloat(match[1].replace(/,/g, ""));
        if (val > 0 && val < 10_000_000) return val;
      }
    }
  }

  // Step 2: Fallback — find any currency amount, pick the largest
  const allAmounts: number[] = [];
  const currencyPattern = /[₹$€£]\s*([\d,]+(?:\.\d{1,2})?)/g;
  const rsPattern = /(?:rs\.?|inr)\s*([\d,]+(?:\.\d{1,2})?)/gi;

  let match;
  while ((match = currencyPattern.exec(text)) !== null) {
    const val = parseFloat(match[1].replace(/,/g, ""));
    if (val > 0 && val < 10_000_000) allAmounts.push(val);
  }
  while ((match = rsPattern.exec(text)) !== null) {
    const val = parseFloat(match[1].replace(/,/g, ""));
    if (val > 0 && val < 10_000_000) allAmounts.push(val);
  }

  // Step 3: Last resort — find any standalone number that looks like a price
  if (allAmounts.length === 0) {
    const numberPattern = /\b(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?)\b/g;
    while ((match = numberPattern.exec(text)) !== null) {
      const val = parseFloat(match[1].replace(/,/g, ""));
      if (val >= 10 && val < 10_000_000) allAmounts.push(val);
    }
  }

  if (allAmounts.length === 0) return null;

  // Return the largest amount (most likely the total)
  return Math.max(...allAmounts);
}

/**
 * Extract a date from OCR text.
 */
function extractDate(text: string): string | null {
  const today = new Date();

  // DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY
  const dmy = text.match(
    /(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/
  );
  if (dmy) {
    const [, d, m, rawY] = dmy;
    const y = rawY.length === 2 ? "20" + rawY : rawY;
    const day = parseInt(d);
    const month = parseInt(m);
    const year = parseInt(y);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31 && year >= 2020 && year <= 2030) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }

  // YYYY-MM-DD (ISO)
  const iso = text.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    const [, y, m, d] = iso;
    const year = parseInt(y);
    const month = parseInt(m);
    const day = parseInt(d);
    if (year >= 2020 && year <= 2030 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${y}-${m}-${d}`;
    }
  }

  // "28 Mar 2026", "March 28, 2026", etc.
  const monthNames: Record<string, string> = {
    jan: "01", january: "01", feb: "02", february: "02",
    mar: "03", march: "03", apr: "04", april: "04",
    may: "05", jun: "06", june: "06", jul: "07", july: "07",
    aug: "08", august: "08", sep: "09", september: "09",
    oct: "10", october: "10", nov: "11", november: "11",
    dec: "12", december: "12",
  };

  const namedDate = text.match(
    /(\d{1,2})\s*(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)[,.\s]+(\d{2,4})/i
  );
  if (namedDate) {
    const [, d, monthStr, rawY] = namedDate;
    const y = rawY.length === 2 ? "20" + rawY : rawY;
    const month = monthNames[monthStr.toLowerCase()];
    if (month) {
      return `${y}-${month}-${String(parseInt(d)).padStart(2, "0")}`;
    }
  }

  // Reverse: "Mar 28, 2026"
  const namedDate2 = text.match(
    /(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)[.\s]+(\d{1,2})[,.\s]+(\d{2,4})/i
  );
  if (namedDate2) {
    const [, monthStr, d, rawY] = namedDate2;
    const y = rawY.length === 2 ? "20" + rawY : rawY;
    const month = monthNames[monthStr.toLowerCase()];
    if (month) {
      return `${y}-${month}-${String(parseInt(d)).padStart(2, "0")}`;
    }
  }

  // Default to today
  return today.toISOString().split("T")[0];
}

/**
 * Suggest a category based on keyword matching in the OCR text.
 */
function suggestCategory(text: string): string | null {
  const lines = text.split("\n").map(l => l.trim().toLowerCase()).filter(l => l.length > 0);
  let bestMatch: string | null = null;
  let bestScore = 0;

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    let score = 0;
    
    for (const keyword of keywords) {
      // Regex to match whole words/phrases, ignoring case and punctuation around it
      const regex = new RegExp(`\\b${keyword}\\b`, "i");
      
      for (let i = 0; i < lines.length; i++) {
        if (regex.test(lines[i])) {
          // Base score is length of keyword (longer words = more confident match)
          let matchScore = keyword.length;
          
          // HUGE boost if the keyword is in the first 5 lines (usually the merchant name)
          // e.g. if line 1 says "STARBUCKS COFFEE", we want to heavily bias towards Food & Drinks
          if (i < 5) {
            matchScore *= 3;
          }
          
          score += matchScore;
        }
      }
    }
    
    if (score > bestScore) {
      bestScore = score;
      bestMatch = category;
    }
  }

  // Require a minimum score to suggest a category, otherwise default to "Other" or null
  // This prevents random 3-letter word matches deep in the receipt from setting the category
  return bestScore >= 4 ? bestMatch : null;
}

/**
 * Extract a merchant/description from the first few lines of OCR text.
 */
function extractDescription(text: string): string | null {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 2 && l.length < 60);

  // Skip lines that are just numbers, dates, or common receipt headers
  const skipPatterns = [
    /^[\d\s\-\/.,₹$]+$/, // pure numbers/currency
    /^(tax\s*invoice|receipt|bill|gst|gstin|cin|fssai|order|token)/i,
    /^\*+$/,
    /^-+$/,
  ];

  for (const line of lines) {
    const shouldSkip = skipPatterns.some((p) => p.test(line));
    if (!shouldSkip) {
      // Capitalize first letter of each word
      return line
        .split(" ")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(" ")
        .slice(0, 50);
    }
  }

  return null;
}

/**
 * Main parse function — takes raw OCR text and returns structured receipt data.
 */
export function parseReceipt(ocrText: string): ParsedReceipt {
  return {
    amount: extractAmount(ocrText),
    date: extractDate(ocrText),
    description: extractDescription(ocrText),
    suggestedCategory: suggestCategory(ocrText),
  };
}
