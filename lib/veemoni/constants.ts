import type { Contact, Message, Transfer, WalletProfile } from "@/lib/types";

export const quickPrompts = [
  "Hey Kemi, are you free for lunch?",
  "Tola, I just sent the invoice payment.",
  "Dami, can you confirm the sprint deposit?",
  "show my balance"
];

export function iso(hoursAgo: number, minutesAgo: number) {
  return new Date(Date.now() - (hoursAgo * 60 + minutesAgo) * 60 * 1000).toISOString();
}

export const seedContacts: Contact[] = [
  { id: "amara-okafor", name: "Amara Okafor", handle: "@amara", status: "Rent split ready", accent: "AO" },
  { id: "ayo-bakare", name: "Ayo Bakare", handle: "@ayo", status: "Available now", accent: "AB" },
  { id: "bisi-adewale", name: "Bisi Adewale", handle: "@bisi", status: "Study group", accent: "BA" },
  { id: "bola-ibrahim", name: "Bola Ibrahim", handle: "@bola", status: "Shared bills", accent: "BI" },
  { id: "chika-emeka", name: "Chika Emeka", handle: "@chika", status: "Event vendor", accent: "CE" },
  { id: "chioma-nwosu", name: "Chioma Nwosu", handle: "@chioma", status: "Online now", accent: "CN" },
  { id: "dami-bello", name: "Dami Bello", handle: "@dami", status: "Freelance payout", accent: "DB" },
  { id: "daniel-uduak", name: "Daniel Uduak", handle: "@daniel", status: "Travel split", accent: "DU" },
  { id: "ekaette-umo", name: "Ekaette Umo", handle: "@ekaette", status: "Family wallet", accent: "EU" },
  { id: "emeka-obi", name: "Emeka Obi", handle: "@emeka", status: "Invoice ready", accent: "EO" },
  { id: "femi-alade", name: "Femi Alade", handle: "@femi", status: "Available now", accent: "FA" },
  { id: "fatima-yusuf", name: "Fatima Yusuf", handle: "@fatima", status: "Market run", accent: "FY" },
  { id: "gideon-ese", name: "Gideon Ese", handle: "@gideon", status: "Project payout", accent: "GE" },
  { id: "grace-owolabi", name: "Grace Owolabi", handle: "@grace", status: "Savings circle", accent: "GO" },
  { id: "halima-sani", name: "Halima Sani", handle: "@halima", status: "School fees", accent: "HS" },
  { id: "henry-okoro", name: "Henry Okoro", handle: "@henry", status: "Lunch split", accent: "HO" },
  { id: "ifeoma-eze", name: "Ifeoma Eze", handle: "@ifeoma", status: "Online now", accent: "IE" },
  { id: "ibrahim-musa", name: "Ibrahim Musa", handle: "@ibrahim", status: "Delivery rider", accent: "IM" },
  { id: "jadesola-akin", name: "Jadesola Akin", handle: "@jadesola", status: "Rent group", accent: "JA" },
  { id: "john-ene", name: "John Ene", handle: "@john", status: "Ready to receive", accent: "JE" },
  { id: "kemi-afolabi", name: "Kemi Afolabi", handle: "@kemi", status: "Available now", accent: "KA" },
  { id: "kunle-ajayi", name: "Kunle Ajayi", handle: "@kunle", status: "Business wallet", accent: "KA" },
  { id: "laila-bello", name: "Laila Bello", handle: "@laila", status: "Food order", accent: "LB" },
  { id: "luke-okafor", name: "Luke Okafor", handle: "@luke", status: "Transport fare", accent: "LO" },
  { id: "maryam-abubakar", name: "Maryam Abubakar", handle: "@maryam", status: "Available now", accent: "MA" },
  { id: "michael-ade", name: "Michael Ade", handle: "@michael", status: "Gym dues", accent: "MA" },
  { id: "noble-igwe", name: "Noble Igwe", handle: "@noble", status: "Presentation contact", accent: "NI" },
  { id: "nuru-hassan", name: "Nuru Hassan", handle: "@nuru", status: "On the move", accent: "NH" },
  { id: "opeyemi-lawal", name: "Opeyemi Lawal", handle: "@opeyemi", status: "Group trip", accent: "OL" },
  { id: "osaze-edo", name: "Osaze Edo", handle: "@osaze", status: "Ticket refund", accent: "OE" },
  { id: "precious-ude", name: "Precious Ude", handle: "@precious", status: "Online now", accent: "PU" },
  { id: "paul-essien", name: "Paul Essien", handle: "@paul", status: "Church dues", accent: "PE" },
  { id: "queen-adamu", name: "Queen Adamu", handle: "@queen", status: "Savings partner", accent: "QA" },
  { id: "qudus-balogun", name: "Qudus Balogun", handle: "@qudus", status: "Vendor wallet", accent: "QB" },
  { id: "rachael-obi", name: "Rachael Obi", handle: "@rachael", status: "Ready to receive", accent: "RO" },
  { id: "ridwan-salami", name: "Ridwan Salami", handle: "@ridwan", status: "Data refund", accent: "RS" },
  { id: "sade-olaniyan", name: "Sade Olaniyan", handle: "@sade", status: "Available now", accent: "SO" },
  { id: "samuel-etta", name: "Samuel Etta", handle: "@samuel", status: "Design invoice", accent: "SE" },
  { id: "tola-mensah", name: "Tola Mensah", handle: "@tola", status: "Banking at 9am", accent: "TM" },
  { id: "temi-adebayo", name: "Temi Adebayo", handle: "@temi", status: "Dinner split", accent: "TA" },
  { id: "uche-nnamdi", name: "Uche Nnamdi", handle: "@uche", status: "Utility bills", accent: "UN" },
  { id: "udoka-amaechi", name: "Udoka Amaechi", handle: "@udoka", status: "Online now", accent: "UA" },
  { id: "victor-ehis", name: "Victor Ehis", handle: "@victor", status: "Ready to receive", accent: "VE" },
  { id: "vivian-okoye", name: "Vivian Okoye", handle: "@vivian", status: "Birthday group", accent: "VO" },
  { id: "wale-fashola", name: "Wale Fashola", handle: "@wale", status: "Business lunch", accent: "WF" },
  { id: "wendy-udo", name: "Wendy Udo", handle: "@wendy", status: "Campus wallet", accent: "WU" },
  { id: "xavier-adeleke", name: "Xavier Adeleke", handle: "@xavier", status: "Event ticket", accent: "XA" },
  { id: "xena-okorie", name: "Xena Okorie", handle: "@xena", status: "Available now", accent: "XO" },
  { id: "yemi-ogun", name: "Yemi Ogun", handle: "@yemi", status: "Football dues", accent: "YO" },
  { id: "yusuf-bello", name: "Yusuf Bello", handle: "@yusuf", status: "Market delivery", accent: "YB" },
  { id: "zainab-ali", name: "Zainab Ali", handle: "@zainab", status: "Online now", accent: "ZA" },
  { id: "zion-okwu", name: "Zion Okwu", handle: "@zion", status: "Music session", accent: "ZO" }
];

export const seedProfile: WalletProfile = {
  id: "wallet-demo",
  ownerName: "Ayo Okonkwo",
  handle: "@ay0",
  currency: "NGN",
  balance: 1245000
};

export const seedMessages: Message[] = [];

export const seedTransfers: Transfer[] = [];
