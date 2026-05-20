# Human Review Exception Validation - Implementation Guide

## Overview

This document explains the updated cycle detection and validation logic in `engine.js`, specifically the strict validation of the `human_review` exception for pipeline cycles.

---

## Business Rule

From the KY Technical Evaluation requirements:

> **The Exception:** There is a Human Review node. This is the **only node allowed to create a cycle**, but it can **only loop back to a Text Correction node**. If it loops back to the start of the pipeline, the backend must reject it.

---

## Implementation Details

### Key Functions

#### 1. `extractCyclePath(cycleEnd, path)`

**Purpose:** Extracts the list of nodes that form a cycle when a back-edge is detected.

**Input:**

- `cycleEnd`: The node ID where the cycle closes
- `path`: Current DFS traversal path (array of node IDs)

**Output:** Array of node IDs forming the cycle

**Example:**

```javascript
path = ["file_upload", "ocr", "summarize", "human_review"];
cycleEnd = "summarize";
// Returns: ["summarize", "human_review"]
// (from the point where we re-entered "summarize")
```

---

#### 2. `validateHumanReviewException(cyclePath, backEdge, nodeMap)`

**Purpose:** Validates if a detected cycle is allowed by the human_review exception.

**Checks Performed:**

| Check | Requirement                           | Error Type                 |
| ----- | ------------------------------------- | -------------------------- |
| 1     | Back-edge source is `human_review`    | `CYCLE_EXCEPTION_VIOLATED` |
| 2     | Back-edge target is `text_correction` | `CYCLE_EXCEPTION_VIOLATED` |
| 3     | Cycle does not contain `file_upload`  | `CYCLE_EXCEPTION_VIOLATED` |

**Return Value:**

```javascript
{
  isValid: true,      // Cycle is allowed
  error: null
}
// OR
{
  isValid: false,     // Cycle is not allowed
  error: {
    type: "CYCLE_EXCEPTION_VIOLATED",
    edgeId: "edge-123",
    nodeIds: ["summarize", "human_review"],
    message: "..."
  }
}
```

---

#### 3. `validateNoCycles(nodes, edges)`

**Purpose:** Main function that detects all cycles and validates them against the human_review exception.

**Algorithm:**

1. Build adjacency list from edges
2. Initialize DFS color map (WHITE/GRAY/BLACK)
3. For each unvisited node, start DFS traversal
4. When a back-edge is detected (neighbor is GRAY):
   - Extract the cycle path
   - Validate against human_review exception
   - Add error only if validation fails
5. Mark nodes as BLACK when done

**Complexity:**

- Time: O(V + E) where V = nodes, E = edges
- Space: O(V) for recursion stack and tracking structures

---

## Valid vs Invalid Cycles

### Valid Cycles ✓

**Pattern: `human_review → text_correction` (with optional intermediate nodes)**

```
text_correction → human_review → text_correction
      ↑                                ↓
      └────────────────────────────────┘

Cycle: [text_correction, human_review, text_correction]
Back-edge: human_review → text_correction ✓ ALLOWED
```

**Complex example:**

```
file_upload → ocr → summarize → human_review → text_correction
                         ↑                              ↓
                         └──────────────────────────────┘

Cycle: [summarize, human_review, text_correction]
Back-edge: human_review → text_correction ✓ ALLOWED
Does not contain file_upload ✓ ALLOWED
```

---

### Invalid Cycles ✗

**Pattern 1: Wrong back-edge source (not human_review)**

```
summarize → human_review
    ↑                ↓
    └────────────────┘

Cycle: [summarize, human_review]
Back-edge: human_review → summarize ✗ INVALID
(Should be human_review → text_correction)
```

**Pattern 2: Wrong back-edge target (not text_correction)**

```
ocr → summarize → human_review
  ↑                      ↓
  └──────────────────────┘

Cycle: [ocr, summarize, human_review]
Back-edge: human_review → ocr ✗ INVALID
(Should be human_review → text_correction)
```

**Pattern 3: Cycle reaches pipeline start (file_upload)**

```
file_upload → ocr → human_review → text_correction
    ↑                                     ↓
    └─────────────────────────────────────┘

Cycle: [file_upload, ocr, human_review, text_correction]
Contains file_upload ✗ INVALID
(Cannot loop back to pipeline start)
```

**Pattern 4: No human_review in cycle**

```
ocr → summarize
  ↑        ↓
  └────────┘

Cycle: [ocr, summarize]
No human_review ✗ INVALID
(Only human_review can create cycles)
```

---

## Error Messages

### `CYCLE_EXCEPTION_VIOLATED`

Returned when a cycle is detected but doesn't meet the human_review exception criteria.

**Examples:**

```json
{
  "type": "CYCLE_EXCEPTION_VIOLATED",
  "edgeId": "edge-123",
  "nodeIds": ["summarize", "ocr"],
  "message": "Cycle back-edge must originate from 'human_review' node, but originates from 'summarize' node"
}
```

```json
{
  "type": "CYCLE_EXCEPTION_VIOLATED",
  "edgeId": "edge-456",
  "nodeIds": ["ocr", "summarize", "human_review"],
  "message": "Cycle back-edge must loop to 'text_correction' node, but loops to 'summarize' node"
}
```

```json
{
  "type": "CYCLE_EXCEPTION_VIOLATED",
  "nodeIds": ["file_upload", "ocr", "human_review", "text_correction"],
  "message": "Cycle from human_review cannot loop back to the pipeline start (file_upload node)"
}
```

---

## Integration with Frontend

### Response Format

When validation fails with a cycle error:

```javascript
{
  "valid": false,
  "errors": [
    {
      "type": "CYCLE_EXCEPTION_VIOLATED",
      "edgeId": "edge-123",
      "nodeIds": ["human_review", "ocr"],
      "message": "Cycle back-edge must loop to 'text_correction' node, but loops to 'ocr' node"
    }
  ]
}
```

### Frontend Highlighting

The frontend can use the response to highlight:

1. **edgeId**: The problematic edge (turn red)
2. **nodeIds**: The nodes involved in the cycle (highlight with warning color)
3. **message**: Display to user explaining why the cycle is invalid

---

## Code Changes Summary

### `engine.js` Updates

1. **Added `extractCyclePath()`**
   - Extracts cycle nodes from DFS path
   - Lines 96-100

2. **Added `validateHumanReviewException()`**
   - Performs 3-part validation of human_review exception
   - Lines 109-160

3. **Updated `validateNoCycles()`**
   - Now tracks DFS path for cycle extraction
   - Calls `validateHumanReviewException()` for each detected cycle
   - Only adds errors for invalid cycles
   - Lines 165-225

4. **Fixed `validateMerger()`**
   - Removed call to undefined `haveCommonAncester()` function
   - Now uses Set deduplication for parent nodes
   - Lines 59-88

---

## Testing

Run the test suite to verify the implementation:

```bash
node src/validation/engine.test.js
```

Test cases cover:

- ✓ Valid human_review → text_correction cycles
- ✗ Invalid cycles (wrong source, wrong target, contains file_upload, etc.)
- ✓ Valid DAGs (no cycles)
- ✓ Complex scenarios with intermediate nodes

---

## Performance Considerations

- **Time Complexity:** O(V + E) - Linear in graph size
- **Space Complexity:** O(V) - One color array, one path array, adjacency list
- **Memory:** Minimal overhead beyond the graph structure
- **Scalability:** Efficient even for large pipelines (100+ nodes)

---

## Future Enhancements

1. **Cycle Path Visualization**: Return complete cycle path to frontend for better UX
2. **Multiple Cycles Detection**: Support detecting and reporting multiple cycles in one pass
3. **Cycle Severity Levels**: Distinguish between critical cycles and warnings
4. **Cycle Recommendations**: Suggest fixes (e.g., "Remove edge X to break cycle")

---

## References

- **Business Rule:** KY Technical Evaluation PDF, Section 3, "Strictly Acyclic (With One Exception)"
- **Algorithm:** Depth-First Search (DFS) with color marking
- **Data Structure:** Adjacency list representation of directed graph
