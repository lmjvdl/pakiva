"use client";

import { useState } from "react";

import { FeedbackForm } from "@/features/feedback/components/feedback-form";
import { MyFeedback } from "@/features/feedback/components/my-feedback";

/** Form plus the sender's history; the history reloads after each submission. */
export function FeedbackPageContent() {
  const [version, setVersion] = useState(0);
  return (
    <div className="flex flex-col gap-8">
      <FeedbackForm onSent={() => setVersion((v) => v + 1)} />
      <MyFeedback refreshKey={version} />
    </div>
  );
}
