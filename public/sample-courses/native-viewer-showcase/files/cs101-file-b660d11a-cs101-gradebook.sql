-- CS101 Course Analytics Schema & Queries
CREATE TABLE students (
    student_id VARCHAR(16) PRIMARY KEY,
    full_name  VARCHAR(100) NOT NULL,
    section    VARCHAR(10) NOT NULL
);

CREATE TABLE submissions (
    submission_id SERIAL PRIMARY KEY,
    student_id    VARCHAR(16) REFERENCES students(student_id),
    lab_number    INT NOT NULL,
    score_pct     NUMERIC(5,2) NOT NULL,
    runtime_ms    NUMERIC(8,2) NOT NULL,
    submitted_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Top 10 fastest passing submissions for Lab 4 (Sorting Benchmark)
SELECT s.full_name, sub.score_pct, sub.runtime_ms
FROM submissions sub
JOIN students s ON s.student_id = sub.student_id
WHERE sub.lab_number = 4 AND sub.score_pct >= 85.00
ORDER BY sub.runtime_ms ASC
LIMIT 10;
