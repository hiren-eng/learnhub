"use client";

import { useState } from "react";
import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import styles from "./QuizPlayer.module.css";

interface QuizQuestion {
  id: string;
  text: string;
  options: string[];
  correctAnswer: number;
  explanation: string | null;
}

export function QuizPlayer({ questions }: { questions: QuizQuestion[] }) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const answeredAll = questions.every((q) => answers[q.id] !== undefined);
  const score = questions.reduce(
    (n, q) => (answers[q.id] === q.correctAnswer ? n + 1 : n),
    0
  );

  const select = (questionId: string, optionIndex: number) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  const reset = () => {
    setAnswers({});
    setSubmitted(false);
  };

  return (
    <div className={styles.quiz}>
      {submitted && (
        <div
          className={[
            styles.scoreBanner,
            score === questions.length ? styles.scorePerfect : "",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          <span className={styles.scoreLabel}>
            {score === questions.length ? "Perfect score! " : "Your result: "}
            <strong>
              {score}/{questions.length} correct
            </strong>
          </span>
        </div>
      )}

      <ol className={styles.questionList}>
        {questions.map((q, qi) => {
          const chosen = answers[q.id];
          const isCorrect = submitted && chosen === q.correctAnswer;
          const isWrong = submitted && chosen !== undefined && chosen !== q.correctAnswer;
          return (
            <li
              key={q.id}
              className={[
                styles.questionCard,
                isCorrect ? styles.cardCorrect : "",
                isWrong ? styles.cardWrong : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <div className={styles.questionHead}>
                <span className={styles.questionNumber}>{qi + 1}</span>
                <p className={styles.questionText}>{q.text}</p>
                {isCorrect && <CheckCircle2 className={styles.resultIconOk} />}
                {isWrong && <XCircle className={styles.resultIconBad} />}
              </div>

              <div className={styles.options} role="radiogroup" aria-label={q.text}>
                {q.options.map((opt, oi) => {
                  const selected = chosen === oi;
                  const showCorrect = submitted && oi === q.correctAnswer;
                  const showWrong = submitted && selected && oi !== q.correctAnswer;
                  return (
                    <button
                      key={oi}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={submitted}
                      onClick={() => select(q.id, oi)}
                      className={[
                        styles.option,
                        selected ? styles.optionSelected : "",
                        showCorrect ? styles.optionCorrect : "",
                        showWrong ? styles.optionWrong : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      <span className={styles.radio} aria-hidden="true" />
                      <span className={styles.optionText}>{opt}</span>
                    </button>
                  );
                })}
              </div>

              {submitted && q.explanation && (
                <p className={styles.explanation}>{q.explanation}</p>
              )}
            </li>
          );
        })}
      </ol>

      <div className={styles.quizFooter}>
        {submitted ? (
          <Button variant="outline" onClick={reset}>
            <RotateCcw className={styles.btnIcon} />
            Try again
          </Button>
        ) : (
          <>
            <Button variant="primary" disabled={!answeredAll} onClick={() => setSubmitted(true)}>
              Submit answers
            </Button>
            {!answeredAll && (
              <span className={styles.quizHint}>Answer every question to submit.</span>
            )}
          </>
        )}
      </div>
    </div>
  );
}
