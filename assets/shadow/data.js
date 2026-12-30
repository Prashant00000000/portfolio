const CONFIG = {
  links: {
    resume: "https://drive.google.com/file/d/13CPQioYewjkqdY8SKpYPaW8wiOMqbjQn/view?usp=sharing", // Google Drive (set sharing to "Anyone with the link")
    github: "https://github.com/Prashant00000000",
    linkedin: "https://www.linkedin.com/in/prashant-upadhyay-3aa420337/",
    leetcode: "https://leetcode.com/u/prashant704/",
    codolio: "",       // https://codolio.com/profile/<username>
    stayoraRepo: "https://github.com/Prashant00000000/Stayora",
    stayoraLive: "https://stayora-two.vercel.app",
    nexaRepo: "",
    prolinkRepo: ""
  }
};
const SKILLS = [ // i = the stars of the ride, x = the rest, shown with them in the recruiter view
  {t:"Languages", i:["C++","Java","JavaScript (ES6+)","SQL"]},
  {t:"Frontend", i:["React.js","Tailwind CSS"], x:["HTML5","CSS3","Bootstrap","EJS","Leaflet (maps)"]},
  {t:"Backend", i:["Node.js","Express.js","REST APIs","WebSocket","Razorpay (UPI, Cards, Refunds)"], x:["Webhooks","Passport.js"], wide:true},
  {t:"Databases", i:["MongoDB","Redis"], x:["Mongoose (Indexes, TTL Indexes, Atomic Updates)"]},
  {t:"Security", i:["OAuth 2.0","Passkeys (WebAuthn)","RBAC"], x:["2FA (TOTP)","Rate Limiting"]},
  {t:"Testing & DevOps", i:["Playwright (E2E)","GitHub Actions (CI)","Docker"], x:["Node.js Test Runner","Nginx","Vercel","Cloudinary"], wide:true},
  {t:"Core CS", i:["Data Structures & Algorithms","OOP","DBMS","Operating Systems","Computer Networks"], x:["System Design"], wide:true},
  {t:"Developer Tools", i:["Git","GitHub"], x:["VS Code","Hoppscotch","Google Lighthouse"]}
];
const JOURNEY = [
  {y:"2022", m:"CLASS 10", t:"Class 10 Completed", s:"Secondary School", d:"Completed Class 10 in 2022."},
  {y:"2024", m:"CLASS 12", t:"Class 12 Completed", s:"Senior Secondary School", d:"Completed Class 12 in 2024, then started B.Tech the same year."},
  {y:"2024", m:"B.TECH", t:"Graduation Begins", s:"Galgotias University, Greater Noida", d:"Started B.Tech in Computer Science and Engineering at Galgotias University (2024 – 2028)."},
  {y:"2025", m:"OCT – NOV 2025", t:"ProLink", s:"Professional Networking Platform", d:"Built a professional networking website with profiles, a ranked feed, skill-based discovery and real-time messaging over WebSockets."},
  {y:"2026", m:"JAN – FEB 2026", t:"NexaAI", s:"Context-Aware AI Workspace", d:"Built an AI chat workspace with Gemini/OpenAI models, streaming replies, saved conversations and summaries to cut token cost."},
  {y:"2026", m:"OCT – DEC 2026", t:"Stayora Goes Live", s:"Vacation Rental Booking Platform", d:"Deployed a booking platform with guest, host and admin roles, Razorpay payments and double-booking protection."},
  {y:"2028", m:"EXPECTED", t:"Graduation Completes", s:"B.Tech CSE, CGPA 8.2 so far", d:"Completing B.Tech in Computer Science and Engineering while building toward an SDE role."}
];
const CERTS = [
  {k:"CERTIFICATE OF ATTENDANCE", t:"Red Hat System Administration I", m:"Red Hat · RH124 · Ver. 10 · May 27, 2026 · 40 credit hours", d:"Attended the Red Hat System Administration I (RH124) course and received a Certificate of Attendance from Red Hat.", c:["Red Hat","Linux","System Administration"], v:"https://www.credly.com/badges/134e8da0-ec27-4f51-a87d-0756c0b5bace"}
];
const FAQ = [
  ["What does Prashant build?", "Full-stack web apps with a focus on reliable backends: booking logic, payments and real-time features. He has built three end-to-end projects: Stayora, NexaAI and ProLink."],
  ["Tech stack?", "C++, Java, JavaScript (ES6+); React.js and Tailwind CSS; Node.js, Express.js, REST APIs, WebSocket, Razorpay; MongoDB, Redis and SQL; Docker and Vercel."],
  ["Education?", "B.Tech in Computer Science and Engineering (2024 – 2028) at Galgotias University, Greater Noida. CGPA 8.2."],
  ["Certificates?", "Red Hat System Administration I (RH124)."],
  ["Is he open to work?", "Yes, he is seeking a Software Development Engineer (SDE) role or internship. Email: uprashant704@gmail.com."],
  ["Biggest project?", "Stayora, a deployed vacation-rental booking platform with guest, host and admin roles, Razorpay payments (test mode), and checks that stop double-booking. Lighthouse mobile score went from 74 to 85."]
];
const PROJECTS = {
  stayora: {n:"01", name:"Stayora", sub:"Vacation Rental Booking Platform", meta:["Live on Vercel", "Oct 2026 – Dec 2026", "Guest · Host · Admin"],
    challenge:"A rental platform has to serve three groups at once: guests who want to find and book a stay, hosts who manage listings, and admins who keep things running. The hard part is correctness. Two guests must not be able to book the same dates, and every payment and refund has to add up.",
    built:"A full-stack vacation-rental booking website with separate guest, host and admin roles, deployed on Vercel. Guests search stays with a map view, save favourites, book dates and pay through Razorpay. Hosts get a dashboard with booking analytics, and guests can raise support tickets without leaving the app.",
    feats:[["Three roles","Guest, host and admin each get their own experience, with role-based access control."],["Search with map view","Find stays by place and see them as pins on a Leaflet map."],["Wishlist & reviews","Guests save stays they like and rate them, with photos delivered through Cloudinary."],["No double bookings","One record per booked night under a unique MongoDB index, with 15-minute holds while payment is pending."],["Razorpay payments","Test-mode UPI and card payments with signature-verified, idempotent webhooks."],["GST, coupons & refunds","GST price breakdown, coupons and policy-based cancellation refunds."],["Secure sign-in","Email verification, Google/GitHub OAuth 2.0, passkeys (WebAuthn) and TOTP 2FA."],["Host dashboard & chat","Booking analytics for hosts, guest-host chat and in-app support tickets."],["PDF booking slips","Downloadable booking slip with a QR code for host check-in."]],
    stack:[["Frontend",["EJS","Bootstrap","Leaflet"]],["Backend",["Node.js","Express.js","REST APIs","Passport.js"]],["Database",["MongoDB","Mongoose"]],["Security",["OAuth 2.0","WebAuthn","TOTP 2FA","Argon2id"]],["Payments",["Razorpay (test mode)"]],["Testing & CI",["Playwright","Node.js Test Runner","GitHub Actions"]],["Deploy",["Docker","Nginx","Vercel","Cloudinary"]]],
    stats:[["270+","Automated tests in CI"],["74 → 85","Lighthouse mobile score"],["4.2 s → 2.4 s","First contentful paint"],["3","User roles"]],
    arch:[["Guest · Host · Admin","Three roles, one app"],["REST API","Node.js + Express"],["MongoDB","Listings, bookings, reviews"]],
    integ:["Razorpay (test mode)","Cloudinary photos","Google / GitHub OAuth","Passkeys (WebAuthn)","Email verification","GitHub Actions CI"],
    flow:[["Pick dates","Guest searches by place or on the map and chooses a stay."],["Hold the nights","Each night is saved under a unique index and held for 15 minutes, so the same stay can't be double-booked."],["Pay","Razorpay checkout in test mode, with a GST price breakdown."],["Confirm or refund","A verified webhook confirms the booking only when the payment is captured and the amount matches; refunds follow the cancellation policy."]],
    links:[["Live Demo ↗","stayoraLive",true],["GitHub","stayoraRepo",false]]},
  nexaai: {n:"02", name:"NexaAI", sub:"Context-Aware AI Workspace", meta:["Jan 2026 – Feb 2026", "Gemini · OpenAI", "Streaming"],
    challenge:"Chatting with an LLM gets expensive and forgetful as conversations grow. Every message resends context, tokens add up, and old chats are hard to find again. It also has to stay fast and stable while many users stream replies at once.",
    built:"An AI chat workspace where users talk to Gemini and OpenAI models and keep their past conversations. Replies stream in word by word, saved chats are searchable, and long conversations are summarised so context stays short and API cost stays low.",
    feats:[["Streaming replies","Answers appear word by word instead of all at once."],["Saved conversations","Every chat is kept so users can pick up where they left off."],["Search across chats","Find any saved conversation quickly."],["Context summaries","Long chats are summarised to cut token usage and API cost."],["Two model providers","Talk to Gemini or OpenAI models from one workspace."],["Redis caching","Caching keeps responses and lookups fast."],["Rate limiting","Protects the API and keeps usage fair."],["Automatic retries","Failed calls are retried for stable performance."],["Private by design","Each user's data is kept separate."]],
    stack:[["Frontend",["React.js"]],["Backend",["Node.js","Express.js","WebSockets"]],["Data",["MongoDB","Redis"]],["AI",["Gemini API","OpenAI API"]]],
    stats:[["2","LLM providers"],["Streaming","Word-by-word replies"],["Redis","Cache + rate limiting"],["Summaries","Shorter context, lower cost"]],
    arch:[["React UI","Chat workspace"],["Express API","Node.js + WebSockets"],["Redis","Cache + rate limiting"],["Gemini / OpenAI","Model providers"]],
    integ:["MongoDB (saved chats)","Per-user isolation","Automatic retries","Conversation summaries"],
    flow:[["Ask","User sends a prompt from the chat workspace."],["Protect","Rate limiting and caching keep the API fast and fair."],["Stream","The reply streams back word by word from Gemini or OpenAI."],["Save & summarise","The chat is saved and searchable; long chats are summarised to cut tokens."]],
    links:[["GitHub","nexaRepo",false]]},
  prolink: {n:"03", name:"ProLink", sub:"Intelligent Professional Networking Platform", meta:["Oct 2025 – Nov 2025", "Real-time", "WebSockets"],
    challenge:"A networking site is only useful if you can find the right people and hear from them instantly. That needs relevant discovery, a feed that ranks what matters, and messaging that stays responsive, while keeping profiles private and spam out.",
    built:"A professional networking website with user profiles and a personalised feed. Skill-based discovery surfaces relevant professionals, ranking logic orders feed posts, and real-time messaging and notifications run over WebSockets with online status and read receipts.",
    feats:[["User profiles","Each professional gets a profile of their own."],["Personalised feed","A feed shaped around the person reading it."],["Skill-based discovery","Find relevant professionals by skill."],["Feed ranking","Ranking logic decides the order of posts."],["Real-time messaging","Chat over WebSockets, with no refresh needed."],["Live notifications","Notifications arrive as things happen."],["Presence & read receipts","See who is online and when messages are read."],["Privacy & spam control","Privacy controls and spam prevention keep the network clean."],["Pagination & images","Pagination keeps long lists fast; images are delivered through Cloudinary."]],
    stack:[["Frontend",["React.js"]],["Backend",["Node.js","Express.js","WebSockets"]],["Data",["MongoDB","Redis"]],["Media",["Cloudinary"]]],
    stats:[["Real-time","Messaging + notifications"],["Skill-based","People discovery"],["Ranked","Feed posts"],["Private","Controls + spam prevention"]],
    arch:[["React UI","Profiles, feed, chat"],["Express API","Node.js REST + WebSockets"],["MongoDB","Profiles, posts, messages"],["Redis","Fast lookups"]],
    integ:["Cloudinary images","Skill-based discovery","Privacy controls","Spam prevention"],
    flow:[["Build profile","Professionals add their skills and details."],["Rank the feed","Ranking logic orders posts; pagination keeps long feeds fast."],["Connect","Skill-based discovery surfaces the right people."],["Talk live","Messages and notifications arrive over WebSockets with online status and read receipts."]],
    links:[["GitHub","prolinkRepo",false]]}
};
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
