// Pure functions: easy to test and explain in a technical interview.
export const tokenize = (text) =>
  text.toLowerCase().match(/c\+\+|c#|[a-z0-9]+(?:[.+#][a-z0-9+#]+)*/g) || [];
export function cosineSimilarity(a, b) {
  const counts = (words) =>
    words.reduce(
      (map, word) => map.set(word, (map.get(word) || 0) + 1),
      new Map(),
    );
  const x = counts(tokenize(a)),
    y = counts(tokenize(b));
  let dot = 0,
    nx = 0,
    ny = 0;
  for (const [word, count] of x) {
    dot += count * (y.get(word) || 0);
    nx += count ** 2;
  }
  for (const count of y.values()) ny += count ** 2;
  return nx && ny ? dot / Math.sqrt(nx * ny) : 0;
}
const aliases = {
  DSA: ["data structures", "algorithms"],
  "REST APIs": ["rest api", "restful api", "restful apis"],
  "Node.js": ["nodejs", "node.js"],
  Express: ["express.js", "expressjs"],
  PostgreSQL: ["postgres", "postgresql"],
  JavaScript: ["javascript", "js"],
  Testing: ["unit tests", "unit testing", "testing"],
};
export function includesSkill(text, skill) {
  const normalized = text.toLowerCase();
  return [skill, ...(aliases[skill] || [])].some((term) => {
    const escaped = term.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(
      "(^|[^a-z0-9+#.])" + escaped + "($|[^a-z0-9+#])",
      "i",
    ).test(normalized);
  });
}
export function analyzeResume(resume, job) {
  const skills = job.skills;
  const matched = skills.filter((skill) => includesSkill(resume, skill));
  const missing = skills.filter((skill) => !matched.includes(skill));
  const skillCoverage = skills.length ? matched.length / skills.length : 0;
  const similarity = cosineSimilarity(
    resume,
    job.title + " " + job.description + " " + skills.join(" "),
  );
  const score = Math.round((0.8 * skillCoverage + 0.2 * similarity) * 100);
  return {
    score,
    matched,
    missing,
    skillCoverage: Math.round(skillCoverage * 100),
    similarity: Math.round(similarity * 100),
    recommendations: missing.length
      ? missing.map(
          (skill) =>
            "Build a practical example using " +
            skill +
            " and mention it only after gaining real experience.",
        )
      : [
          "Add measurable outcomes and project links to demonstrate your skills.",
        ],
    questions: skills
      .slice(0, 5)
      .map(
        (skill) =>
          "Explain a real project where you used " +
          skill +
          ". What trade-off did you make?",
      ),
    method: "Local NLP: 80% skill coverage + 20% cosine similarity",
  };
}
export function eligible(user, job) {
  const deadline =
    typeof job.deadline === "string"
      ? job.deadline.slice(0, 10)
      : job.deadline.toISOString().slice(0, 10);
  return {
    allowed:
      Number(user.cgpa) >= Number(job.min_cgpa) &&
      job.branches.includes(user.branch) &&
      deadline >= new Date().toISOString().slice(0, 10),
    cgpa: Number(user.cgpa) >= Number(job.min_cgpa),
    branch: job.branches.includes(user.branch),
    open: deadline >= new Date().toISOString().slice(0, 10),
  };
}
