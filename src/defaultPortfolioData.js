import { projectsData } from "./projectsData";

export const defaultPortfolioData = {
  profile: {
    name: "Hariyapuraju Kesava Sravan",
    jobTitle: "System Engineer @ Publicis Sapient",
    location: "Bengaluru, Karnataka, India",
    avatarUrl: `${import.meta.env.BASE_URL}sravan.jpeg`,
    resumeUrl: `${import.meta.env.BASE_URL}resumekesavasravan.pdf`,
    githubUrl: "https://github.com/kesavasravan",
    linkedinUrl: "https://www.linkedin.com/in/kesava-sravan/",
    email: "kesavasravan467@gmail.com",
    phone: "+91-93984 95822",
    phoneHref: "tel:+919398495822",
    footerText: "© 2026 Hariyapuraju Kesava Sravan — Portfolio built with React & Framer Motion"
  },
  availability: {
    openToRoles: true,
    statusText: "Open to exciting Applied AI, Agentic AI, and Backend Engineering roles.",
    preferredRoles: "Applied AI Engineer, AI Systems Engineer, Backend Engineer",
    noticePeriod: "Negotiable",
    workMode: "Bengaluru / Hybrid / Remote"
  },
  summary:
    "Applied AI Specialist with hands-on experience architecting, scaling, and deploying production AI systems and Agentic workflows. Skilled in bridging enterprise customer requirements with robust AI architecture, leveraging LLMs (Groq, GPT, Claude, Gemini), Model Context Protocol (MCP), LangGraph, and RAG pipelines powered by FastAPI and cloud containerization. Proven track record of end-to-end technical ownership, enterprise API integrations, vector databases, and production monitoring for high-reliability AI applications.",
  experiences: [
    {
      id: "exp-1",
      title: "System Engineer",
      company: "Publicis Sapient, Bengaluru",
      duration: "Feb 2025 – Present",
      bullets: [
        "Architected and deployed production AI agent workflows using Agentic Studio and Model Context Protocol (MCP) servers, integrating enterprise APIs to automate complex operational workloads.",
        "Engineered high-performance semantic search pipelines utilizing multi-provider vector embeddings and FAISS vector databases, cutting retrieval latency by 40% while improving query accuracy.",
        "Streamlined containerized microservices deployment with Docker, Docker Compose, and Jenkins CI/CD pipelines, driving high availability, zero-downtime releases, and 99.9% deployment reliability.",
        "Implemented comprehensive production monitoring and observability infrastructure using Prometheus and Grafana to track LLM token metrics, API latencies, and agent execution health in real time.",
        "Partnered directly with cross-functional enterprise stakeholders in a technical consulting capacity to translate business constraints into scalable, production-ready AI solution architectures."
      ]
    }
  ],
  skills: [
    {
      id: "skill-1",
      category: "Languages",
      size: "medium",
      items: ["Python", "Java", "SQL", "C"]
    },
    {
      id: "skill-2",
      category: "Backend & APIs",
      size: "medium",
      items: ["FastAPI", "Spring Boot", "REST APIs", "Microservices", "JWT", "RBAC", "Node.js"]
    },
    {
      id: "skill-3",
      category: "AI Engineering",
      size: "large",
      items: [
        "LLMs (Groq / GPT / Claude / Gemini)",
        "Agentic AI",
        "Model Context Protocol (MCP)",
        "RAG & Hybrid Search",
        "LangChain & LCEL",
        "LangGraph",
        "Structured Output (Pydantic)",
        "Prompt Engineering",
        "Semantic Search",
        "FAISS & ChromaDB",
        "Hugging Face",
        "Sentence Transformers",
        "Multimodal / Vision QA",
        "scikit-learn"
      ]
    },
    {
      id: "skill-4",
      category: "Databases",
      size: "small",
      items: ["PostgreSQL", "MySQL", "Vector DBs (FAISS, Chroma)"]
    },
    {
      id: "skill-5",
      category: "Cloud & DevOps",
      size: "large",
      items: [
        "Docker",
        "Docker Compose",
        "Kubernetes",
        "Jenkins",
        "GitHub Actions",
        "CI/CD",
        "AWS",
        "Azure",
        "GCP",
        "Linux"
      ]
    },
    {
      id: "skill-6",
      category: "Observability",
      size: "small",
      items: ["Prometheus", "Grafana", "LangSmith"]
    }
  ],
  projects: projectsData,
  education: [
    {
      id: "edu-1",
      degree: "B.Tech – Electrical and Computer Engineering",
      institution: "Amrita Vishwa Vidyapeetham, Coimbatore",
      duration: "2020 – 2024 | CGPA: 7.5 / 10"
    }
  ]
};
