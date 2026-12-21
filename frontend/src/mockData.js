export const SAMPLE_REQUESTS = [
  {
    label: "Vague E-commerce",
    text: "Build a modern e-commerce website quickly. Users should be able to browse products and buy them. Make it scalable and mobile-friendly.",
  },
  {
    label: "Contradictory Deadline",
    text: "We need a simple booking portal ready by next Friday. Also make sure it has custom payment integration, multi-language support, and full admin analytics. Actually, let's launch the whole thing in 3 days if possible.",
  },
  {
    label: "Clean Project Brief",
    text: "Build a landing page for our dental clinic with an appointment form, services list, and Google Maps location. Deadline is January 15. Budget is $1,500. Contact email for leads is clinic@example.com.",
  },
];

export const MOCK_RESPONSE = {
  requirements: [
    {
      item: "Product browsing",
      status: "Confirmed",
      evidence_quote: "Users should be able to browse products",
      evidence_verified: true,
      risk_note: null,
    },
    {
      item: "Mobile responsiveness",
      status: "Confirmed",
      evidence_quote: "mobile-friendly",
      evidence_verified: true,
      risk_note: null,
    },
    {
      item: "Modern design style",
      status: "Unclear",
      evidence_quote: "modern e-commerce website",
      evidence_verified: true,
      risk_note: "Vague term: 'modern' needs concrete design references",
    },
    {
      item: "Scalability target",
      status: "Unclear",
      evidence_quote: "Make it scalable",
      evidence_verified: true,
      risk_note: "No expected user count or traffic volume specified",
    },
    {
      item: "Payment gateway",
      status: "Missing",
      evidence_quote: null,
      evidence_verified: false,
      risk_note: "Required for 'buy them' checkout flow",
    },
  ],
  conflicts: [
    "Timeline 'quickly' conflicts with building a full scalable e-commerce store.",
  ],
  questions: [
    { priority: "High", question: "Which payment gateway should be integrated (Stripe, Razorpay, PayPal)?" },
    { priority: "High", question: "What is your exact target launch date?" },
    { priority: "Medium", question: "Do you have 2–3 reference websites for the 'modern' design style?" },
    { priority: "Medium", question: "Roughly how many products and monthly visitors do you expect?" },
  ],
  brief_markdown: `## Project Brief: E-Commerce Website

### Confirmed Scope
- Product browsing
- Mobile-friendly layout

### Needs Clarification
- Design style ("modern" — awaiting reference links)
- Scalability requirements (expected traffic & catalog size)
- Payment gateway selection
- Target launch date

### Key Risks
- Timeline ("quickly") conflicts with full e-commerce scope.`,
};