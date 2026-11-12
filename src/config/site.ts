/**
 * Central brand + marketing content. Edit this file to change names, copy,
 * courses and the numbers shown on the landing page.
 */
export const siteConfig = {
  name: "FutureMind AI Research Academy",
  shortName: "FutureMind",
  subName: "AI Research Academy",
  tagline: "Empowering Minds. Building the Future with AI & Research.",
  description:
    "AI & Machine Learning training, FYP and thesis guidance, research paper writing and AI model development — education and research excellence under one roof.",

  /**
   * Landing-page stats.
   * - `null`  → use the live value from the database (where one exists), or hide the stat.
   * - number  → show this fixed number instead (e.g. totals from before the platform existed).
   * Only enter numbers you can back up.
   */
  stats: {
    studentsTrained: null as number | null, // live: student accounts
    projectsCompleted: null as number | null, // live: completed requests
    researchPapersPublished: null as number | null, // no live source — hidden until set
    successRatePercent: null as number | null, // live: completed ÷ (completed + cancelled)
    countriesReached: null as number | null, // no live source — hidden until set
  },
};

export type Course = {
  slug: string;
  title: string;
  level: string;
  description: string;
  topics: string[];
  icon: "brain" | "cpu" | "chart" | "layers" | "message";
  accent: "blue" | "cyan" | "green" | "violet" | "sky";
};

export const courses: Course[] = [
  {
    slug: "artificial-intelligence",
    title: "Artificial Intelligence",
    level: "Beginner → Intermediate",
    description: "Core AI concepts, search, reasoning and intelligent agents — the foundation for everything else.",
    topics: ["Python for AI", "Search & Planning", "Knowledge Representation", "AI Ethics"],
    icon: "brain",
    accent: "blue",
  },
  {
    slug: "machine-learning",
    title: "Machine Learning",
    level: "Intermediate",
    description: "Build, evaluate and deploy predictive models with scikit-learn on real-world datasets.",
    topics: ["Regression & Classification", "Feature Engineering", "Model Evaluation", "MLOps Basics"],
    icon: "cpu",
    accent: "cyan",
  },
  {
    slug: "data-science",
    title: "Data Science",
    level: "Beginner → Intermediate",
    description: "Turn raw data into insight with pandas, statistics and compelling visualisation.",
    topics: ["Pandas & NumPy", "Statistics", "Data Visualisation", "SQL for Analysis"],
    icon: "chart",
    accent: "green",
  },
  {
    slug: "deep-learning",
    title: "Deep Learning",
    level: "Advanced",
    description: "Neural networks from first principles to CNNs, RNNs and Transformers with PyTorch.",
    topics: ["Neural Networks", "CNNs & Computer Vision", "Sequence Models", "PyTorch"],
    icon: "layers",
    accent: "violet",
  },
  {
    slug: "nlp-generative-ai",
    title: "NLP & Generative AI",
    level: "Advanced",
    description: "Language models, embeddings, RAG pipelines and building applications with LLMs.",
    topics: ["Text Processing", "Transformers & LLMs", "Prompt Engineering", "RAG Systems"],
    icon: "message",
    accent: "sky",
  },
];

export const offerings = {
  education: {
    title: "Education & Training",
    description: "Industry-aligned, project-based programs that take you from fundamentals to job-ready skills.",
    items: [
      "AI & Machine Learning",
      "Data Science",
      "Web Development",
      "Deep Learning",
      "Natural Language Processing",
      "Hands-on Projects",
    ],
  },
  research: {
    title: "Research & Consultancy",
    description: "One-on-one guidance from researchers for your final year project, thesis and publications.",
    items: [
      "FYP Guidance",
      "Thesis & Dissertation Support",
      "Research Paper Writing & Publication",
      "Literature Review",
      "Data Analysis",
      "AI Model Development",
    ],
  },
};
