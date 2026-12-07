"use strict";
/**
 * Role profiles used for job recommendation, skill-gap analysis and ATS keyword coverage.
 * Skill names must match canonical names in ./skills.js.
 * `keywords` are extra free-text terms that describe the role (used by TF-IDF matching).
 */
const ROLES = [
  {
    id: "frontend", title: "Frontend Developer", family: "Engineering",
    required: ["JavaScript", "HTML", "CSS", "React", "Git"],
    nice: ["TypeScript", "Redux", "Tailwind CSS", "Next.js", "Responsive Design", "Jest", "REST APIs", "Figma", "Webpack", "Vite"],
    keywords: "user interface components accessibility performance browser web application state management single page",
    projects: ["A responsive dashboard with charts, filters and dark mode", "A Next.js blog with server-side rendering and a CMS", "Rebuild a popular app's landing page pixel-perfect and score 95+ on Lighthouse"],
  },
  {
    id: "backend", title: "Backend Developer", family: "Engineering",
    required: ["Node.js", "REST APIs", "SQL", "Git", "MongoDB"],
    nice: ["Express.js", "PostgreSQL", "Redis", "Docker", "JWT", "Microservices", "GraphQL", "System Design", "AWS", "Unit Testing"],
    keywords: "server api authentication database scalability caching queues performance endpoints middleware",
    projects: ["A REST API with JWT auth, rate limiting and OpenAPI docs", "A URL shortener with Redis caching and analytics", "A job-queue based email service with retries"],
  },
  {
    id: "fullstack", title: "Full-Stack Developer", family: "Engineering",
    required: ["JavaScript", "React", "Node.js", "MongoDB", "REST APIs", "Git"],
    nice: ["TypeScript", "Express.js", "PostgreSQL", "Docker", "AWS", "JWT", "Redux", "Next.js", "CI/CD", "Tailwind CSS"],
    keywords: "mern stack end to end web application frontend backend deployment authentication responsive",
    projects: ["A MERN app with auth, file uploads and role-based access", "A real-time chat app with WebSockets", "Deploy a full-stack app with CI/CD and a custom domain"],
  },
  {
    id: "java", title: "Java Developer", family: "Engineering",
    required: ["Java", "Spring Boot", "SQL", "OOP", "Git"],
    nice: ["Microservices", "MySQL", "Hibernate", "Docker", "REST APIs", "JUnit", "Kafka", "AWS", "Data Structures", "Design Patterns"],
    keywords: "enterprise backend spring hibernate jpa maven multithreading collections",
    projects: ["A banking REST service with Spring Boot and MySQL", "An event-driven order service using Kafka", "A multithreaded file-processing utility with JUnit coverage"],
  },
  {
    id: "python", title: "Python Developer", family: "Engineering",
    required: ["Python", "Git", "SQL", "REST APIs"],
    nice: ["Django", "Flask", "FastAPI", "PostgreSQL", "Docker", "PyTest", "Linux", "AWS", "Redis", "OOP"],
    keywords: "automation scripting backend api web scraping testing packaging",
    projects: ["A FastAPI service with PostgreSQL and automated tests", "A web scraper with scheduling and a dashboard", "A CLI tool published to PyPI"],
  },
  {
    id: "dataanalyst", title: "Data Analyst", family: "Data",
    required: ["SQL", "Excel", "Data Analysis", "Data Visualization", "Python"],
    nice: ["Power BI", "Tableau", "Pandas", "Statistics", "NumPy", "Matplotlib", "A/B Testing", "ETL", "Looker"],
    keywords: "dashboards reporting insights business metrics kpi cleaning analysis stakeholders trends",
    projects: ["A sales dashboard in Power BI or Tableau with drill-downs", "An end-to-end EDA notebook on a public dataset with written insights", "A SQL case study: cohort retention and funnel analysis"],
  },
  {
    id: "datascientist", title: "Data Scientist", family: "Data",
    required: ["Python", "Machine Learning", "Statistics", "Pandas", "Scikit-learn", "SQL"],
    nice: ["NumPy", "Deep Learning", "TensorFlow", "PyTorch", "Data Visualization", "Jupyter", "A/B Testing", "NLP", "Matplotlib"],
    keywords: "modeling prediction classification regression feature engineering evaluation experiments hypothesis",
    projects: ["A churn-prediction model with proper validation and feature importance", "A recommender system on MovieLens", "An A/B test analysis with confidence intervals"],
  },
  {
    id: "mlengineer", title: "Machine Learning Engineer", family: "Data",
    required: ["Python", "Machine Learning", "Deep Learning", "PyTorch", "Docker", "Git"],
    nice: ["TensorFlow", "Scikit-learn", "NLP", "Computer Vision", "FastAPI", "AWS", "Linux", "CI/CD", "Hugging Face", "LLMs"],
    keywords: "training inference deployment model serving pipelines mlops optimization gpu experiment tracking",
    projects: ["Train and serve an image classifier behind a FastAPI endpoint in Docker", "Fine-tune a small transformer and publish it on Hugging Face", "An ML pipeline with experiment tracking and automated retraining"],
  },
  {
    id: "genai", title: "Generative AI Engineer", family: "Data",
    required: ["Python", "LLMs", "Generative AI", "RAG", "REST APIs"],
    nice: ["LangChain", "Hugging Face", "FastAPI", "Docker", "NLP", "PyTorch", "Git", "NoSQL", "Redis"],
    keywords: "prompt engineering embeddings vector database retrieval agents chatbot fine-tuning evaluation",
    projects: ["A RAG chatbot over your own PDFs with citations", "An agent that calls tools and logs every step", "An evaluation harness comparing prompts and models"],
  },
  {
    id: "dataengineer", title: "Data Engineer", family: "Data",
    required: ["Python", "SQL", "ETL", "Apache Spark", "Data Warehousing"],
    nice: ["Airflow", "Kafka", "AWS", "Snowflake", "dbt", "Docker", "Hadoop", "PostgreSQL", "Linux", "Git"],
    keywords: "pipelines batch streaming lakehouse orchestration ingestion transformation schema modeling",
    projects: ["A daily ETL pipeline orchestrated with Airflow into a warehouse", "A streaming ingestion demo with Kafka and Spark", "A dbt project with tests and documentation"],
  },
  {
    id: "devops", title: "DevOps Engineer", family: "Infrastructure",
    required: ["Linux", "Docker", "Kubernetes", "CI/CD", "Git", "AWS"],
    nice: ["Terraform", "Ansible", "Jenkins", "GitHub Actions", "Prometheus", "Grafana", "Bash", "Nginx", "Python", "Azure"],
    keywords: "automation infrastructure as code deployment monitoring reliability pipelines containers scaling",
    projects: ["A CI/CD pipeline that tests, builds and deploys a container to Kubernetes", "Infrastructure as code for a three-tier app using Terraform", "A monitoring stack with Prometheus alerts and Grafana dashboards"],
  },
  {
    id: "cloud", title: "Cloud Engineer", family: "Infrastructure",
    required: ["AWS", "Linux", "Networking", "Docker", "Terraform"],
    nice: ["Azure", "Google Cloud", "Kubernetes", "Python", "Bash", "CI/CD", "Ansible", "Git"],
    keywords: "cloud architecture vpc iam serverless storage compute cost optimization high availability",
    projects: ["A serverless API with Lambda, API Gateway and DynamoDB", "A highly available static site with CDN and IaC", "A VPC with public and private subnets built entirely in Terraform"],
  },
  {
    id: "android", title: "Android Developer", family: "Mobile",
    required: ["Android", "Kotlin", "Java", "Git", "REST APIs"],
    nice: ["Jetpack Compose", "Firebase", "SQLite", "Unit Testing", "Agile", "Design Patterns", "CI/CD"],
    keywords: "mobile app lifecycle mvvm room retrofit play store material design",
    projects: ["A habit tracker with Room, MVVM and Jetpack Compose", "A news reader with offline caching", "Publish an app on the Play Store"],
  },
  {
    id: "crossplatform", title: "Mobile App Developer (React Native / Flutter)", family: "Mobile",
    required: ["JavaScript", "React Native", "REST APIs", "Git"],
    nice: ["Flutter", "Dart", "TypeScript", "Firebase", "Redux", "Android", "iOS", "Jest"],
    keywords: "cross platform mobile navigation native modules push notifications app store",
    projects: ["A food-ordering app with maps and push notifications", "A fitness tracker with offline-first storage", "Ship one app to both app stores"],
  },
  {
    id: "uiux", title: "UI/UX Designer", family: "Design",
    required: ["Figma", "UI Design", "UX Design", "Wireframing", "Prototyping", "User Research"],
    nice: ["Design Systems", "Usability Testing", "Adobe XD", "Photoshop", "Illustrator", "Responsive Design", "HTML", "CSS"],
    keywords: "user flows personas interaction design accessibility usability heuristics case study visual hierarchy",
    projects: ["A full case study: research, flows, wireframes, prototype and test results", "Redesign an app you use daily and document the reasoning", "A small design system with tokens and components in Figma"],
  },
  {
    id: "qa", title: "QA / Test Automation Engineer", family: "Engineering",
    required: ["Manual Testing", "Test Automation", "Selenium", "SQL", "Jira"],
    nice: ["Postman", "Cypress", "Playwright", "JUnit", "TestNG", "Java", "Python", "Git", "CI/CD", "JMeter", "Agile"],
    keywords: "test cases regression bug reports defect lifecycle coverage api testing performance testing",
    projects: ["A Selenium or Playwright suite with page objects and CI", "An API test collection in Postman with environments and assertions", "A performance test with JMeter and a written report"],
  },
  {
    id: "security", title: "Cybersecurity Analyst", family: "Security",
    required: ["Cybersecurity", "Networking", "Linux", "Network Security", "Vulnerability Assessment"],
    nice: ["Wireshark", "Nmap", "Burp Suite", "OWASP", "SIEM", "Splunk", "Python", "Penetration Testing", "Incident Response", "Cryptography", "Kali Linux", "Firewalls"],
    keywords: "threat detection vulnerabilities monitoring incident logs compliance risk soc malware",
    projects: ["A home lab with a SIEM ingesting and alerting on logs", "An OWASP Top 10 assessment write-up of a deliberately vulnerable app", "A packet-analysis report using Wireshark"],
  },
  {
    id: "ba", title: "Business Analyst", family: "Business",
    required: ["Business Analysis", "Requirements Gathering", "SQL", "Excel", "Stakeholder Management"],
    nice: ["Power BI", "Tableau", "Jira", "Agile", "UML", "Data Analysis", "Confluence", "Scrum"],
    keywords: "user stories process mapping documentation workshops gap analysis stakeholders acceptance criteria",
    projects: ["A BRD and process map for a real workflow with measurable outcomes", "A KPI dashboard for a business case with a recommendation deck", "User stories with acceptance criteria for a small product"],
  },
  {
    id: "marketing", title: "Digital Marketing Specialist", family: "Business",
    required: ["SEO", "Google Analytics", "Content Marketing", "Social Media Marketing", "Copywriting"],
    nice: ["Google Ads", "Meta Ads", "Email Marketing", "SEM", "HubSpot", "Canva", "Market Research", "Excel"],
    keywords: "campaigns conversion traffic engagement brand audience growth funnel analytics reporting",
    projects: ["Grow a blog or page and document traffic before and after", "A paid-campaign plan with budget, targeting and expected results", "An SEO audit of a real site with prioritised fixes"],
  },
  {
    id: "pm", title: "Associate Product Manager", family: "Business",
    required: ["Product Management", "Roadmapping", "Agile", "Stakeholder Management", "Market Research"],
    nice: ["Jira", "Data Analysis", "SQL", "A/B Testing", "Figma", "Scrum", "Requirements Gathering", "Google Analytics"],
    keywords: "product strategy prioritization user needs metrics launch discovery backlog roadmap okrs",
    projects: ["A product teardown with a proposed roadmap and success metrics", "A PRD for a feature, with user stories and a prioritisation framework", "Run a small user-interview study and share the findings"],
  },
  {
    id: "swe", title: "Software Engineer", family: "Engineering",
    required: ["Data Structures", "Algorithms", "OOP", "Git", "System Design"],
    nice: ["Java", "Python", "C++", "SQL", "Docker", "REST APIs", "Design Patterns", "Unit Testing", "Agile", "CI/CD"],
    keywords: "software development problem solving code review testing scalable maintainable engineering",
    projects: ["A key-value store with persistence and tests", "A rate limiter library with benchmarks", "Solve and write up 100 well-chosen algorithm problems"],
  },
];

module.exports = { ROLES };
