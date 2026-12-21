# BriefReady — Test Dataset (12 Sample Client Requests)

Use these messages to evaluate **Extraction Precision** and **Evidence Match Rate** across vague, contradictory, and clear client requests.

---

## Category A: Vague Requests (Missing specifics, deadlines, or owners)

### Test 01 — E-Commerce Website (Primary Demo Sample)
> "Hi, we need a modern e-commerce website quickly. Customers should be able to browse products and buy them online. Make it look super clean and scalable. Let me know when you can start."

- **Expected Confirmed:** Product browsing, Product purchasing
- **Expected Unclear:** "modern" design, "quickly" (timeline), "clean and scalable"
- **Expected Missing:** Payment gateway, number of pages, product count, exact deadline, project owner

### Test 02 — Mobile App Redesign
> "Our current app feels outdated. We want a fresh redesign with better user experience and smooth performance ASAP. Also add some AI features if possible."

- **Expected Confirmed:** App redesign
- **Expected Unclear:** "fresh redesign", "better user experience", "smooth performance", "ASAP", "some AI features"
- **Expected Missing:** Platform (iOS/Android/both), target screens, specific AI use case, deadline, budget

### Test 03 — Company Portfolio Site
> "Can you build a nice portfolio website for our startup? It should show our work, look professional on mobile, and help us get more leads. Keep it simple and finish soon."

- **Expected Confirmed:** Portfolio website, showcase work, mobile-friendly
- **Expected Unclear:** "nice", "professional", "simple", "finish soon", "get more leads"
- **Expected Missing:** Lead capture method (form/email/CRM), number of projects/pages, hosting/domain owner, exact launch date

### Test 04 — Internal Dashboard
> "We need a dashboard to track our sales team's data easily. Should have charts, look good, and be easy for everyone to use. We might add more things later."

- **Expected Confirmed:** Sales tracking dashboard, charts
- **Expected Unclear:** "easily", "look good", "easy for everyone", "more things later" (scope creep)
- **Expected Missing:** Data source/API, specific metrics/KPIs, user roles/auth, deadline, owner

---

## Category B: Contradictory Requests (Conflicting goals, timelines, or budgets)

### Test 05 — Impossible Timeline & Budget
> "We need a full custom CRM with an AI chatbot, payment billing, and zero bugs launched by this Friday. Our total budget is ₹5,000. Keep it enterprise-grade."

- **Expected Conflicts:**
  - Full custom CRM + AI chatbot + zero bugs vs. "this Friday" deadline
  - "enterprise-grade" scope vs. ₹5,000 budget
- **Expected Missing:** Hosting/API cost owner, exact feature list, user roles

### Test 06 — Minimalist vs. Feature-Packed
> "Build a super minimal, single-page landing site that loads instantly. It must include a full video gallery, live customer chat, 10 interactive 3D product models, and an embedded blog."

- **Expected Conflicts:**
  - "super minimal, single-page" and "loads instantly" vs. video gallery + 10 interactive 3D models + embedded blog
- **Expected Unclear:** "loads instantly"
- **Expected Missing:** Deadline, content/3D asset provider, hosting platform

### Test 07 — No Login vs. Personalization
> "Users should never have to sign up or log in to use the app. However, they must have saved personal dashboards, private order history, and role-based admin access."

- **Expected Conflicts:**
  - "never have to sign up or log in" vs. saved personal dashboards, private order history, and role-based admin access
- **Expected Missing:** Platform, deadline, authentication/security method

### Test 08 — Deadline & Approval Mismatch
> "The final app has to go live on January 10. Our CEO is on leave until January 15 and cannot approve any designs or copy before then, and nothing can go live without his sign-off."

- **Expected Conflicts:**
  - Go live on January 10 vs. CEO unavailable until January 15 + mandatory sign-off before launch
- **Expected Missing:** Backup approver, scope/feature list, deliverables

---

## Category C: Clear Requests (Well-defined features, dates, and owners)

### Test 09 — Landing Page Sprint
> "Build a 3-section marketing landing page (Hero, Features, Contact Form) in React and Tailwind CSS. Contact form submissions must email hello@acme.in. Assets and copy will be provided by Ravi by Jan 5, 2027. Final delivery due Jan 12, 2027."

- **Expected Confirmed:** 3 sections (Hero, Features, Contact Form), React + Tailwind CSS, email target (`hello@acme.in`), asset owner (Ravi), asset date (Jan 5, 2027), delivery date (Jan 12, 2027)
- **Expected Missing:** Hosting/deployment owner (minor) or none

### Test 10 — REST API Endpoint Build
> "Create a FastAPI endpoint `POST /leads` that accepts name, email, and phone (JSON), validates email format, saves records to PostgreSQL, and returns HTTP 201. Owner: Priya (Backend Lead). Staging deployment due Jan 20, 2027."

- **Expected Confirmed:** `POST /leads` endpoint, FastAPI, fields (name, email, phone), email validation, PostgreSQL storage, HTTP 201 response, owner (Priya), deadline (Jan 20, 2027)
- **Expected Missing:** Auth/rate-limiting requirements (optional check)

### Test 11 — Blog CMS Migration
> "Migrate 25 existing blog posts from WordPress to Markdown files in our Next.js repo, keeping existing URL slugs and image alt text intact. Content audit handled by Arjun. Target completion: Feb 1, 2027."

- **Expected Confirmed:** 25 blog posts, WordPress to Markdown migration, Next.js repo, preserve URL slugs & alt text, owner (Arjun), deadline (Feb 1, 2027)
- **Expected Missing:** Redirect strategy if any URLs change (optional check)

### Test 12 — QA Bug Fix Pass
> "Fix the 3 checkout bugs logged in Jira tickets PAY-101, PAY-102, and PAY-103 on the staging branch. Add unit tests covering each fix. Reviewer: Divya. Pull request due by Dec 28, 2026 at 5:00 PM IST."

- **Expected Confirmed:** 3 Jira bugs (PAY-101, PAY-102, PAY-103), staging branch target, unit tests required, reviewer (Divya), deadline (Dec 28, 2026, 5:00 PM IST)
- **Expected Missing:** None critical
