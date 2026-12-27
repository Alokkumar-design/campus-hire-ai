import test from "node:test";
import assert from "node:assert/strict";
import {
  cosineSimilarity,
  includesSkill,
  analyzeResume,
  eligible,
} from "../server/matching.js";
test("cosine similarity is bounded, symmetric and handles empty documents", () => {
  assert.equal(cosineSimilarity("React SQL", "React SQL"), 1);
  assert.equal(cosineSimilarity("React", "Python"), 0);
  assert.equal(cosineSimilarity("", "React"), 0);
  assert.equal(
    cosineSimilarity("SQL SQL React", "SQL Docker"),
    cosineSimilarity("SQL Docker", "SQL SQL React"),
  );
});
test("skill matching recognizes aliases and does not confuse Java with JavaScript", () => {
  assert.equal(
    includesSkill("I use JavaScript, C++ and RESTful APIs.", "Java"),
    false,
  );
  assert.equal(includesSkill("I use C++ and RESTful APIs.", "C++"), true);
  assert.equal(includesSkill("data structures and algorithms", "DSA"), true);
  assert.equal(includesSkill("I use Node.js", "Node.js"), true);
  assert.equal(includesSkill("RESTful APIs", "REST APIs"), true);
});
test("resume matching explains coverage and gaps", () => {
  const result = analyzeResume("I built apps with React and SQL.", {
    title: "Engineer",
    description: "Build web applications",
    skills: ["React", "SQL", "Docker"],
  });
  assert.deepEqual(result.matched, ["React", "SQL"]);
  assert.deepEqual(result.missing, ["Docker"]);
  assert.equal(result.skillCoverage, 67);
  assert.ok(result.score >= 53 && result.score <= 74);
});
test("eligibility checks branch, grade and deadline", () => {
  const job = { min_cgpa: 8, branches: ["CSE"], deadline: "2099-12-31" };
  assert.equal(eligible({ cgpa: 9, branch: "CSE" }, job).allowed, true);
  assert.equal(eligible({ cgpa: 7, branch: "CSE" }, job).allowed, false);
  assert.equal(eligible({ cgpa: 9, branch: "ECE" }, job).allowed, false);
  assert.equal(
    eligible({ cgpa: 9, branch: "CSE" }, { ...job, deadline: "2000-01-01" })
      .allowed,
    false,
  );
});
