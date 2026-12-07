"use strict";
/**
 * Shared skills taxonomy.
 *  - `aliases`  : safe to match anywhere in free text (word-boundary aware)
 *  - `loose`    : ambiguous words ("go", "r", "spring") - only trusted when they
 *                 appear as an exact token inside a Skills section
 */
const LOOSE_NAMES = new Set(["c", "r", "go", "swift", "spring", "oracle", "excel"]);

const sk = (name, cat, aliases = [], loose = []) => {
  const lower = name.toLowerCase();
  const base = LOOSE_NAMES.has(lower) ? [] : [lower];
  return {
    name,
    cat,
    aliases: [...base, ...aliases.map((a) => a.toLowerCase())],
    loose: [...(LOOSE_NAMES.has(lower) ? [lower] : []), ...loose.map((a) => a.toLowerCase())],
  };
};

const SKILLS = [
  // ---- Languages
  sk("JavaScript", "Languages", ["js", "es6", "ecmascript", "vanilla js"]),
  sk("TypeScript", "Languages", ["ts"]),
  sk("Python", "Languages", ["python3", "python 3"]),
  sk("Java", "Languages", ["core java", "java 8", "java 11", "java 17"]),
  sk("C", "Languages"),
  sk("C++", "Languages", ["cpp"]),
  sk("C#", "Languages", ["csharp", "c sharp"]),
  sk("Go", "Languages", ["golang"]),
  sk("Rust", "Languages"),
  sk("PHP", "Languages"),
  sk("Ruby", "Languages"),
  sk("Kotlin", "Languages"),
  sk("Swift", "Languages"),
  sk("Dart", "Languages"),
  sk("R", "Languages"),
  sk("MATLAB", "Languages"),
  sk("Scala", "Languages"),
  sk("Bash", "Languages", ["shell scripting", "shell script", "shell"]),
  sk("SQL", "Languages", ["t-sql", "pl/sql", "plsql"]),
  sk("HTML", "Languages", ["html5"]),
  sk("CSS", "Languages", ["css3"]),
  sk("Sass", "Languages", ["scss"]),

  // ---- Frontend
  sk("React", "Frontend", ["react.js", "reactjs", "react js"]),
  sk("Next.js", "Frontend", ["nextjs", "next js"]),
  sk("Vue.js", "Frontend", ["vue", "vuejs", "vue js"]),
  sk("Angular", "Frontend", ["angularjs", "angular.js"]),
  sk("Svelte", "Frontend", ["sveltekit"]),
  sk("Redux", "Frontend", ["redux toolkit", "rtk"]),
  sk("Tailwind CSS", "Frontend", ["tailwind", "tailwindcss"]),
  sk("Bootstrap", "Frontend"),
  sk("Material UI", "Frontend", ["mui", "material-ui", "material ui"]),
  sk("jQuery", "Frontend"),
  sk("Webpack", "Frontend"),
  sk("Vite", "Frontend"),
  sk("Responsive Design", "Frontend", ["responsive web design", "responsive ui"]),
  sk("Three.js", "Frontend", ["threejs"]),

  // ---- Backend
  sk("Node.js", "Backend", ["node", "nodejs", "node js"]),
  sk("Express.js", "Backend", ["express.js", "expressjs", "express js"], ["express"]),
  sk("Django", "Backend"),
  sk("Flask", "Backend"),
  sk("FastAPI", "Backend"),
  sk("Spring Boot", "Backend", ["springboot", "spring boot"]),
  sk("Spring", "Backend", ["spring framework", "spring mvc"]),
  sk(".NET", "Backend", ["dotnet", "asp.net", ".net core", "asp.net core"]),
  sk("Laravel", "Backend"),
  sk("Ruby on Rails", "Backend", ["rails", "ror"]),
  sk("NestJS", "Backend", ["nest.js"]),
  sk("REST APIs", "Backend", ["rest api", "rest apis", "restful", "restful api", "restful apis", "rest-api"], ["rest"]),
  sk("GraphQL", "Backend"),
  sk("Microservices", "Backend", ["micro-services", "microservice"]),
  sk("WebSockets", "Backend", ["websocket", "socket.io"]),
  sk("JWT", "Backend", ["json web token", "json web tokens"]),
  sk("OAuth", "Backend", ["oauth2", "oauth 2.0"]),
  sk("gRPC", "Backend"),
  sk("Hibernate", "Backend", ["jpa"]),

  // ---- Databases
  sk("MongoDB", "Databases", ["mongo"]),
  sk("Mongoose", "Databases"),
  sk("MySQL", "Databases"),
  sk("PostgreSQL", "Databases", ["postgres", "postgre sql"]),
  sk("SQLite", "Databases"),
  sk("Redis", "Databases"),
  sk("Firebase", "Databases", ["firestore"]),
  sk("Supabase", "Databases"),
  sk("Elasticsearch", "Databases", ["elastic search"]),
  sk("Oracle", "Databases", ["oracle db", "oracle database"]),
  sk("SQL Server", "Databases", ["mssql", "ms sql", "microsoft sql server"]),
  sk("DynamoDB", "Databases"),
  sk("Cassandra", "Databases"),
  sk("NoSQL", "Databases", ["no sql"]),
  sk("Prisma", "Databases"),
  sk("SQLAlchemy", "Databases"),

  // ---- Cloud & DevOps
  sk("AWS", "Cloud & DevOps", ["amazon web services", "aws lambda", "ec2", "s3"]),
  sk("Azure", "Cloud & DevOps", ["microsoft azure"]),
  sk("Google Cloud", "Cloud & DevOps", ["gcp", "google cloud platform"]),
  sk("Docker", "Cloud & DevOps"),
  sk("Kubernetes", "Cloud & DevOps", ["k8s"]),
  sk("Terraform", "Cloud & DevOps"),
  sk("Ansible", "Cloud & DevOps"),
  sk("Jenkins", "Cloud & DevOps"),
  sk("GitHub Actions", "Cloud & DevOps"),
  sk("CI/CD", "Cloud & DevOps", ["ci cd", "cicd", "ci-cd", "continuous integration"]),
  sk("Linux", "Cloud & DevOps", ["ubuntu"]),
  sk("Nginx", "Cloud & DevOps"),
  sk("Prometheus", "Cloud & DevOps"),
  sk("Grafana", "Cloud & DevOps"),
  sk("Vercel", "Cloud & DevOps"),
  sk("Netlify", "Cloud & DevOps"),
  sk("Heroku", "Cloud & DevOps"),

  // ---- Data & AI
  sk("Machine Learning", "Data & AI", ["ml", "machine-learning"]),
  sk("Deep Learning", "Data & AI", ["deep-learning", "neural networks"]),
  sk("NLP", "Data & AI", ["natural language processing"]),
  sk("Computer Vision", "Data & AI"),
  sk("Generative AI", "Data & AI", ["genai", "gen ai", "generative ai"]),
  sk("LLMs", "Data & AI", ["llm", "large language models", "large language model"]),
  sk("RAG", "Data & AI", ["retrieval augmented generation", "retrieval-augmented generation"]),
  sk("LangChain", "Data & AI"),
  sk("Hugging Face", "Data & AI", ["huggingface", "transformers"]),
  sk("TensorFlow", "Data & AI"),
  sk("PyTorch", "Data & AI"),
  sk("Keras", "Data & AI"),
  sk("Scikit-learn", "Data & AI", ["sklearn", "scikit learn", "scikit-learn"]),
  sk("OpenCV", "Data & AI"),
  sk("Pandas", "Data & AI"),
  sk("NumPy", "Data & AI"),
  sk("SciPy", "Data & AI"),
  sk("Matplotlib", "Data & AI"),
  sk("Seaborn", "Data & AI"),
  sk("Plotly", "Data & AI"),
  sk("Jupyter", "Data & AI", ["jupyter notebook", "jupyter notebooks"]),
  sk("Data Analysis", "Data & AI", ["data analytics", "data analyst"]),
  sk("Data Visualization", "Data & AI", ["data visualisation", "data viz"]),
  sk("Statistics", "Data & AI", ["statistical analysis", "statistical modeling"]),
  sk("A/B Testing", "Data & AI", ["ab testing", "a/b test", "a/b tests"]),
  sk("Power BI", "Data & AI", ["powerbi", "power-bi"]),
  sk("Tableau", "Data & AI"),
  sk("Excel", "Data & AI", ["ms excel", "microsoft excel", "advanced excel", "excel formulas", "pivot tables"]),
  sk("Looker", "Data & AI", ["looker studio", "data studio"]),
  sk("Apache Spark", "Data & AI", ["spark", "pyspark"]),
  sk("Hadoop", "Data & AI"),
  sk("Kafka", "Data & AI", ["apache kafka"]),
  sk("Airflow", "Data & AI", ["apache airflow"]),
  sk("ETL", "Data & AI", ["etl pipelines", "elt"]),
  sk("Data Warehousing", "Data & AI", ["data warehouse", "data warehouses"]),
  sk("Snowflake", "Data & AI"),
  sk("dbt", "Data & AI"),
  sk("Big Data", "Data & AI"),

  // ---- Mobile
  sk("Android", "Mobile", ["android sdk", "android development", "android studio"]),
  sk("iOS", "Mobile", ["ios development", "xcode"]),
  sk("React Native", "Mobile"),
  sk("Flutter", "Mobile"),
  sk("Jetpack Compose", "Mobile"),
  sk("SwiftUI", "Mobile"),

  // ---- Testing
  sk("Jest", "Testing"),
  sk("Mocha", "Testing"),
  sk("Cypress", "Testing"),
  sk("Selenium", "Testing"),
  sk("Playwright", "Testing"),
  sk("JUnit", "Testing"),
  sk("PyTest", "Testing"),
  sk("TestNG", "Testing"),
  sk("Postman", "Testing"),
  sk("JMeter", "Testing"),
  sk("Unit Testing", "Testing", ["unit tests", "unit-testing"]),
  sk("Manual Testing", "Testing", ["manual qa"]),
  sk("Test Automation", "Testing", ["automation testing", "automated testing", "test automation"]),

  // ---- Design
  sk("Figma", "Design"),
  sk("Adobe XD", "Design", ["xd"]),
  sk("Sketch", "Design"),
  sk("Photoshop", "Design", ["adobe photoshop"]),
  sk("Illustrator", "Design", ["adobe illustrator"]),
  sk("Canva", "Design"),
  sk("Wireframing", "Design", ["wireframes", "wireframe"]),
  sk("Prototyping", "Design", ["prototypes", "prototype"]),
  sk("User Research", "Design"),
  sk("Usability Testing", "Design"),
  sk("Design Systems", "Design", ["design system"]),
  sk("UI Design", "Design", ["ui/ux", "ui design", "ui-design"], ["ui"]),
  sk("UX Design", "Design", ["ux design", "ux-design", "user experience", "ui/ux"], ["ux"]),

  // ---- Tools & Practices
  sk("Git", "Tools & Practices", ["version control"]),
  sk("GitHub", "Tools & Practices"),
  sk("GitLab", "Tools & Practices"),
  sk("Bitbucket", "Tools & Practices"),
  sk("Agile", "Tools & Practices", ["agile methodology", "agile methodologies"]),
  sk("Scrum", "Tools & Practices"),
  sk("Jira", "Tools & Practices"),
  sk("Trello", "Tools & Practices"),
  sk("Confluence", "Tools & Practices"),
  sk("Notion", "Tools & Practices"),
  sk("VS Code", "Tools & Practices", ["vscode", "visual studio code"]),
  sk("Data Structures", "Tools & Practices", ["dsa", "data structure", "data structures and algorithms", "data structures & algorithms"]),
  sk("Algorithms", "Tools & Practices", ["algorithm", "competitive programming"]),
  sk("OOP", "Tools & Practices", ["object oriented programming", "object-oriented programming", "object oriented", "object-oriented"]),
  sk("System Design", "Tools & Practices", ["system-design", "low level design", "high level design"]),
  sk("Design Patterns", "Tools & Practices"),
  sk("TDD", "Tools & Practices", ["test driven development", "test-driven development"]),

  // ---- Security
  sk("Cybersecurity", "Security", ["cyber security", "information security", "infosec"]),
  sk("Penetration Testing", "Security", ["pentesting", "pen testing", "pentest", "ethical hacking"]),
  sk("Network Security", "Security"),
  sk("Networking", "Security", ["tcp/ip", "computer networks", "computer networking"]),
  sk("OWASP", "Security", ["owasp top 10"]),
  sk("Wireshark", "Security"),
  sk("Burp Suite", "Security", ["burpsuite"]),
  sk("Nmap", "Security"),
  sk("Metasploit", "Security"),
  sk("Kali Linux", "Security"),
  sk("SIEM", "Security"),
  sk("Splunk", "Security"),
  sk("Cryptography", "Security"),
  sk("Incident Response", "Security"),
  sk("Vulnerability Assessment", "Security", ["vulnerability management"]),
  sk("Firewalls", "Security", ["firewall"]),

  // ---- Business & Marketing
  sk("SEO", "Business & Marketing", ["search engine optimization", "search engine optimisation"]),
  sk("SEM", "Business & Marketing"),
  sk("Google Analytics", "Business & Marketing", ["ga4"]),
  sk("Google Ads", "Business & Marketing", ["adwords", "google adwords"]),
  sk("Meta Ads", "Business & Marketing", ["facebook ads"]),
  sk("Social Media Marketing", "Business & Marketing", ["smm", "social media management"]),
  sk("Content Marketing", "Business & Marketing"),
  sk("Email Marketing", "Business & Marketing"),
  sk("Copywriting", "Business & Marketing"),
  sk("HubSpot", "Business & Marketing"),
  sk("Salesforce", "Business & Marketing"),
  sk("CRM", "Business & Marketing"),
  sk("Business Analysis", "Business & Marketing", ["business analyst"]),
  sk("Requirements Gathering", "Business & Marketing", ["requirement gathering", "requirements analysis", "brd", "frd"]),
  sk("Stakeholder Management", "Business & Marketing"),
  sk("Product Management", "Business & Marketing", ["product manager"]),
  sk("Roadmapping", "Business & Marketing", ["product roadmap", "roadmap"]),
  sk("Market Research", "Business & Marketing"),
  sk("UML", "Business & Marketing"),
];

const CATEGORY_ORDER = [
  "Languages", "Frontend", "Backend", "Databases", "Cloud & DevOps", "Data & AI",
  "Mobile", "Testing", "Design", "Security", "Business & Marketing", "Tools & Practices", "Other",
];

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&");

// alias -> skill (strict + loose) for exact-token canonicalisation
const EXACT = new Map();
// compiled strict regexes for free-text scanning
const STRICT = [];
for (const s of SKILLS) {
  for (const a of [...s.aliases, ...s.loose]) if (!EXACT.has(a)) EXACT.set(a, s);
  const alts = s.aliases.map(esc).sort((a, b) => b.length - a.length);
  if (alts.length) {
    STRICT.push({ skill: s, re: new RegExp(`(?<![A-Za-z0-9+#.])(?:${alts.join("|")})(?![A-Za-z0-9+#])`, "i") });
  }
}
const BY_NAME = new Map(SKILLS.map((s) => [s.name.toLowerCase(), s]));

const PROFICIENCY = new Set([
  "expert", "advanced", "intermediate", "beginner", "proficient", "basic", "familiar", "good", "strong",
  "working knowledge", "fluent", "native", "excellent", "average", "professional",
]);

/** Map a raw token ("node", "ReactJS (hooks)") to a taxonomy skill or null. */
function lookup(token) {
  if (!token) return null;
  let t = token.trim().toLowerCase().replace(/[.,;:]+$/, "");
  if (EXACT.has(t)) return EXACT.get(t);
  t = t.replace(/\s*\(.*?\)\s*/g, " ").replace(/\s+/g, " ").trim();
  return EXACT.get(t) || null;
}

/** Skills mentioned anywhere in free text (strict aliases only). */
function scanSkills(text) {
  const found = new Set();
  const t = String(text || "");
  for (const { skill, re } of STRICT) if (re.test(t)) found.add(skill.name);
  return found;
}

/** Having the key skill implies the listed ones (PostgreSQL -> SQL, React -> JavaScript ...). */
const IMPLIES = {
  postgresql: ["SQL"], mysql: ["SQL"], sqlite: ["SQL"], "sql server": ["SQL"], oracle: ["SQL"],
  github: ["Git"], gitlab: ["Git"], bitbucket: ["Git"], "github actions": ["CI/CD", "Git"], jenkins: ["CI/CD"],
  react: ["JavaScript", "HTML", "CSS"], "next.js": ["React", "JavaScript"], "vue.js": ["JavaScript"],
  angular: ["TypeScript", "JavaScript"], redux: ["JavaScript"], jquery: ["JavaScript"], typescript: ["JavaScript"],
  "tailwind css": ["CSS"], bootstrap: ["CSS", "HTML"], sass: ["CSS"],
  "node.js": ["JavaScript"], "express.js": ["Node.js", "JavaScript", "REST APIs"], nestjs: ["Node.js", "TypeScript", "REST APIs"],
  django: ["Python", "REST APIs"], flask: ["Python", "REST APIs"], fastapi: ["Python", "REST APIs"],
  pandas: ["Python"], numpy: ["Python"], "scikit-learn": ["Python", "Machine Learning"],
  tensorflow: ["Python", "Machine Learning", "Deep Learning"], pytorch: ["Python", "Machine Learning", "Deep Learning"],
  keras: ["Machine Learning", "Deep Learning"], langchain: ["LLMs", "Generative AI"], rag: ["LLMs", "Generative AI"],
  "hugging face": ["NLP"], "spring boot": ["Java", "Spring", "REST APIs"], spring: ["Java"], hibernate: ["Java"],
  junit: ["Java", "Unit Testing"], jest: ["Unit Testing", "JavaScript"], pytest: ["Python", "Unit Testing"],
  "react native": ["React", "JavaScript"], flutter: ["Dart"], "jetpack compose": ["Kotlin", "Android"],
  "power bi": ["Data Visualization"], tableau: ["Data Visualization"], matplotlib: ["Data Visualization", "Python"],
  seaborn: ["Data Visualization", "Python"], plotly: ["Data Visualization"],
  selenium: ["Test Automation"], cypress: ["Test Automation"], playwright: ["Test Automation"], testng: ["Test Automation"],
  "penetration testing": ["Cybersecurity"], wireshark: ["Networking"], nmap: ["Networking"], "kali linux": ["Linux"],
  mongoose: ["MongoDB", "Node.js"], mongodb: ["NoSQL"], redis: ["NoSQL"], dynamodb: ["NoSQL"], cassandra: ["NoSQL"],
};

/** Add implied skills to a Set of lower-cased skill names. */
function expandSkills(set) {
  const out = new Set(set);
  for (const k of set) for (const implied of IMPLIES[k] || []) out.add(implied.toLowerCase());
  return out;
}

const categoryOf = (name) => (BY_NAME.get(String(name).toLowerCase()) || {}).cat || "Other";
const isProficiencyWord = (w) => PROFICIENCY.has(String(w).trim().toLowerCase());

module.exports = { expandSkills, IMPLIES, SKILLS, CATEGORY_ORDER, lookup, scanSkills, categoryOf, isProficiencyWord, BY_NAME };
