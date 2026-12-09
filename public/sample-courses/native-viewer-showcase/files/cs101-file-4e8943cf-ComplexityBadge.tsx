import React from "react";

interface ComplexityBadgeProps {
  algorithm: string;
  bigO: string;
  stable?: boolean;
}

export const ComplexityBadge: React.FC<ComplexityBadgeProps> = ({ algorithm, bigO, stable = false }) => (
  <div className="cs101-badge" role="status" aria-label={`${algorithm} complexity ${bigO}`}>
    <strong>{algorithm}</strong>
    <code>{bigO}</code>
    {stable && <span className="pill">Stable</span>}
  </div>
);
