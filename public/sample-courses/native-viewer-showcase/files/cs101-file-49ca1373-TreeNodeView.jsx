import React from "react";

export function TreeNodeView({ value, left, right }) {
  return (
    <div className="bst-node">
      <div className="bst-key">{value}</div>
      {(left || right) && (
        <div className="bst-children">
          <div>{left ? <TreeNodeView {...left} /> : <span className="empty">∅</span>}</div>
          <div>{right ? <TreeNodeView {...right} /> : <span className="empty">∅</span>}</div>
        </div>
      )}
    </div>
  );
}
